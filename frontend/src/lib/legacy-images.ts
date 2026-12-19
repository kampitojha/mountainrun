/**
 * The old Cloudinary account (cloud "yppcqzt6") was disabled, so every image it
 * hosted now returns 401. Event banners, medals and gallery photos that still
 * point there (in the database or in static data) are swapped for replacement
 * images served from /public. Proof screenshots are left untouched.
 */
const LEGACY_CLOUD = "res.cloudinary.com/yppcqzt6/";

const REPLACEMENTS: Record<string, string> = {
  // Indian Navy Day Virtual Run
  kpfem28nllfoxfbnvl6f: "/images/legacy/navy-day-banner.jpg",
  vmqhadpic2oajjtgsl2w: "/images/legacy/navy-day-medal.jpg",
  // National Unity Day 2026
  national_unity_day_2026_cinematic_poster: "/images/legacy/unity-day-banner.jpg",
  national_unity_day_2026_front_back_medal: "/images/legacy/unity-day-medal.jpg",
  // Gandhi Jayanti Victory Run 2026
  gandhi_jayanti_victory_run_2026_cinematic_poster: "/images/legacy/gandhi-jayanti-banner.jpg",
  gandhi_jayanti_2026_front_back_medal: "/images/legacy/gandhi-jayanti-medal.jpg",
  // Rise and Run
  z3irhiy27sznnx99tksm: "/images/legacy/rise-and-run-banner.jpg",
  xhuqaapggiy90hlydcg2: "/images/legacy/rise-and-run-medal.jpg",
  // Sports Day Celebration
  qqrxyzirjkj6yshgkwgg: "/images/legacy/sports-day-banner.jpg",
  tumjbluryk13dbxl4adt: "/images/sports-day-medal-real.jpg",
  // Independence Day Virtual Run 2026
  uvujs4wpdunrnmz9rfqt: "/images/legacy/independence-day-banner.jpg",
  // Gallery / home moments
  rvdzipinqggetawf59rw: "/images/sports-day-medal-real.jpg",
  q5fmj1anwfnmoyjbtv7g: "/images/legacy/gallery-proud-finisher.jpg",
  ajcdq8u8mzcfsxyyv32o: "/images/legacy/gallery-independence-day.jpg",
  // Claim jersey page
  ng4hz1fuxpkipsauk2rc: "/images/mountain-run-tshirt-real.png",
};

export function fixLegacyImage(url: string): string;
export function fixLegacyImage(url: string | null | undefined): string | undefined;
export function fixLegacyImage(url: string | null | undefined): string | undefined {
  if (!url) return url ?? undefined;
  if (!url.includes(LEGACY_CLOUD)) return url;
  const file = url.split("?")[0].split("/").pop() ?? "";
  const id = file.replace(/\.[a-z0-9]+$/i, "");
  return REPLACEMENTS[id] ?? url;
}
