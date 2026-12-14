import { getApiUrl } from "../../../../../lib/api";
import type { ApiEvent } from "../../../../../lib/events-api";
import { decodeInlineImage, inlineImageVersion, isInlineImage } from "../../../../../lib/event-media";

// Serves event images that the API stores inline (data URLs) as real image files,
// so pages link to them instead of embedding megabytes of base64. The URL carries
// a version, so the CDN and browsers may keep each response for a year.

const ONE_YEAR = 60 * 60 * 24 * 365;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string; kind: string; version: string }> },
) {
  const { slug, kind, version } = await params;
  if (kind !== "banner" && kind !== "medal") {
    return new Response("Not found", { status: 404 });
  }

  let event: ApiEvent | undefined;
  try {
    const response = await fetch(getApiUrl(`/api/events/${encodeURIComponent(slug)}`), {
      cache: "no-store",
    });
    if (response.ok) {
      event = ((await response.json()) as { data?: ApiEvent }).data;
    }
  } catch {
    // API down: fall through to 404 below (not cached for long).
  }

  const source = kind === "banner" ? event?.bannerImageUrl : event?.medalImageUrl;
  if (!source) {
    return new Response("Not found", {
      status: 404,
      headers: { "Cache-Control": "public, max-age=60, s-maxage=60" },
    });
  }

  if (!isInlineImage(source)) {
    // Image now lives on a normal URL (e.g. Cloudinary): send people there.
    return Response.redirect(new URL(source, request.url), 307);
  }

  const image = decodeInlineImage(source);
  if (!image) {
    return new Response("Not found", { status: 404 });
  }

  // An old version link (image replaced since) still gets the current image,
  // but only for a short while so the CDN does not pin it.
  const current = inlineImageVersion(source) === version;
  const cacheControl = current
    ? `public, max-age=${ONE_YEAR}, s-maxage=${ONE_YEAR}, immutable`
    : "public, max-age=300, s-maxage=300";

  return new Response(image.bytes as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": image.contentType,
      "Content-Length": String(image.bytes.byteLength),
      "Cache-Control": cacheControl,
      "CDN-Cache-Control": cacheControl,
    },
  });
}
