import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/clerk-auth.js";
import { isCloudinaryConfigured, uploadImageToCloudinary } from "../services/cloudinary.service.js";
import { ApiError } from "../utils/api-error.js";
import { validateBody } from "../utils/validate.js";
import { z } from "zod";

const uploadImageSchema = z.object({
  /** data:image/...;base64,... or https URL */
  file: z.string().min(20, "Image data is required"),
  folder: z.string().max(80).optional(),
});

const MAX_DATA_URL_CHARS = 16_000_000; // ~12MB payload

export async function uploadProofImage(request: AuthenticatedRequest, response: Response) {
  const payload = validateBody(uploadImageSchema, request);

  if (payload.file.startsWith("data:") && payload.file.length > MAX_DATA_URL_CHARS) {
    throw new ApiError(413, "Image is too large. Use an image under ~12 MB.");
  }

  if (!payload.file.startsWith("data:") && !payload.file.startsWith("https://")) {
    throw new ApiError(400, "Provide a data URL or https image URL");
  }

  // Prefer Cloudinary when configured (scalable CDN storage), with inline fallback if Cloudinary fails.
  if (isCloudinaryConfigured()) {
    try {
      const uploaded = await uploadImageToCloudinary(
        payload.file,
        payload.folder ?? "mountainrun/proofs",
      );
      response.status(201).json({
        data: {
          url: uploaded.secure_url,
          provider: "cloudinary",
          bytes: uploaded.bytes,
        },
      });
      return;
    } catch (error) {
      console.warn(
        "[uploadProofImage] Cloudinary upload failed, falling back to inline storage:",
        error instanceof Error ? error.message : error,
      );
    }
  }

  // Fallback: accept remote https URLs as-is; accept compressed data URLs directly.
  if (payload.file.startsWith("https://")) {
    response.status(201).json({
      data: {
        url: payload.file,
        provider: "direct-url",
      },
    });
    return;
  }

  if (payload.file.length > 6_000_000) {
    throw new ApiError(
      413,
      "Image is too large for inline fallback. Please use an image under 4 MB.",
    );
  }

  response.status(201).json({
    data: {
      url: payload.file,
      provider: "inline-data-url",
      warning: "Stored as inline data URL (Cloudinary unavailable).",
    },
  });
}

export async function uploadConfig(_request: AuthenticatedRequest, response: Response) {
  response.json({
    data: {
      cloudinary: isCloudinaryConfigured(),
      maxDataUrlChars: MAX_DATA_URL_CHARS,
      accepted: ["image/jpeg", "image/png", "image/webp", "image/heic"],
    },
  });
}
