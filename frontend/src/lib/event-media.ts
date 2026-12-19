/**
 * Event images uploaded while Cloudinary was unavailable are stored by the API as
 * inline `data:image/...;base64,...` strings. Put straight into the page, one
 * 2-3 MB image ends up ~10 times in the HTML (img, preload, og/twitter tags,
 * JSON-LD, RSC payload), so a single event page grows to 30+ MB.
 *
 * Instead we point those images at /event-media/<slug>/<kind>/<version>, a small
 * route that decodes the image once and lets the CDN cache it for a year. The
 * version changes whenever the image changes, so a new upload shows right away.
 */

import { fixLegacyImage } from "./legacy-images";

export type EventMediaKind = "banner" | "medal";

export function isInlineImage(url: string | null | undefined): url is string {
  return typeof url === "string" && url.startsWith("data:");
}

/** Short, cheap fingerprint of a data URL (length + sampled FNV-1a). */
export function inlineImageVersion(dataUrl: string): string {
  let hash = 0x811c9dc5;
  const step = Math.max(1, Math.floor(dataUrl.length / 4096));
  for (let i = 0; i < dataUrl.length; i += step) {
    hash ^= dataUrl.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  // Always include the tail, where small edits to an image usually show up.
  for (let i = Math.max(0, dataUrl.length - 256); i < dataUrl.length; i++) {
    hash ^= dataUrl.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `${dataUrl.length.toString(36)}${(hash >>> 0).toString(36)}`;
}

/** Returns a normal URL for an event image; inline data URLs become /event-media links. */
export function publicEventImageUrl(
  url: string | null | undefined,
  slug: string,
  kind: EventMediaKind,
): string | undefined {
  if (!url) return undefined;
  if (!isInlineImage(url)) return fixLegacyImage(url);
  return `/event-media/${encodeURIComponent(slug)}/${kind}/${inlineImageVersion(url)}`;
}

/** Decodes `data:image/png;base64,....` into bytes + content type. */
export function decodeInlineImage(dataUrl: string): { contentType: string; bytes: Uint8Array } | null {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,/i.exec(dataUrl);
  if (!match) return null;
  const base64 = dataUrl.slice(match[0].length);
  return {
    contentType: match[1].toLowerCase(),
    bytes: Uint8Array.from(Buffer.from(base64, "base64")),
  };
}
