import { getApiUrl } from "./api";
import type { PublicEvent } from "../app/data/events";
import { allPublicEvents, getEventBySlug } from "../app/data/events";
import { publicEventImageUrl } from "./event-media";
import { fixLegacyImage } from "./legacy-images";

export type ApiEvent = {
  id: string;
  title: string;
  slug: string;
  description: string;
  status: string;
  startsAt: string;
  endsAt: string;
  distances: string[];
  priceInPaise: number;
  paymentRequired?: boolean;
  medalIncluded?: boolean;
  featured?: boolean;
  phase?: "upcoming" | "live" | "past";
  registrationOpen?: boolean;
  city?: string | null;
  couponCode?: string | null;
  showCouponOnCard?: boolean;
  activityTypes?: string[];
  benefits?: string[];
  finishers?: number | null;
  verifiedResults?: number | null;
  cities?: number | null;
  resultNote?: string | null;
  bannerImageUrl?: string | null;
  medalImageUrl?: string | null;
  _count?: { registrations: number };
  stats?: {
    registrations?: number;
    verifiedResults?: number;
    finishers?: number;
  };
};

function formatDateRange(startsAt: string, endsAt: string) {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const tz = "Asia/Kolkata";

  const startYear = new Intl.DateTimeFormat("en-GB", { year: "numeric", timeZone: tz }).format(start);
  const endYear = new Intl.DateTimeFormat("en-GB", { year: "numeric", timeZone: tz }).format(end);
  const startMonth = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: tz }).format(start);
  const endMonth = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: tz }).format(end);
  const sameMonth = startYear === endYear && startMonth === endMonth;

  const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", timeZone: tz });
  const monthYear = new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: tz,
  });

  if (sameMonth) {
    return `${day.format(start)}-${day.format(end)} ${monthYear.format(end)}`;
  }

  const full = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: tz,
  });
  return `${full.format(start)} – ${full.format(end)}`;
}

function deriveCompareAtPrice(priceInPaise: number): string | undefined {
  if (!priceInPaise || priceInPaise <= 0) return undefined;
  if (priceInPaise === 44900) return "Rs. 500";
  const price = priceInPaise / 100;
  const raw = price * 1.71;
  const rounded = Math.max(Math.round(raw / 50) * 50, price + 100);
  return `Rs. ${rounded}`;
}

export function mapApiEventToPublic(
  event: ApiEvent,
  forcePhase?: "upcoming" | "past",
): PublicEvent {
  const isPast =
    forcePhase === "past" ||
    event.phase === "past" ||
    event.registrationOpen === false ||
    ["COMPLETED", "CLOSED", "CANCELLED"].includes(event.status);

  const staticMatch = allPublicEvents.find((item) => item.slug === event.slug);
  const apiFinishers = event.stats?.finishers ?? event._count?.registrations;
  const apiVerified = event.stats?.verifiedResults ?? event._count?.registrations;

  return {
    name: event.title,
    slug: event.slug,
    date: formatDateRange(event.startsAt, event.endsAt),
    distance: event.distances.join(" / "),
    price:
      !event.paymentRequired || event.priceInPaise <= 0
        ? "Free"
        : `Rs. ${Math.round(event.priceInPaise / 100)}`,
    description: event.description,
    highlight:
      staticMatch?.highlight ??
      (isPast
        ? "Completed · Tap to view recap and rewards."
        : "Open for registration · Choose distance and join."),
    banner: staticMatch?.banner ?? (isPast ? "Past race" : "Open event"),
    // Inline (base64) uploads become /event-media links so pages stay small.
    bannerImageUrl:
      publicEventImageUrl(event.bannerImageUrl, event.slug, "banner") ??
      fixLegacyImage(staticMatch?.bannerImageUrl) ??
      undefined,
    medalImageUrl: publicEventImageUrl(event.medalImageUrl, event.slug, "medal"),
    reward: staticMatch?.reward ?? (isPast ? "Medal + certificate" : "Register now"),
    couponCode: event.couponCode ?? undefined,
    showCouponOnCard: event.showCouponOnCard ?? undefined,
    activityTypes: event.activityTypes ?? ["running"],
    benefits: event.benefits ?? staticMatch?.benefits ?? [],
    status: isPast ? "past" : "upcoming",
    startsAt: event.startsAt ?? undefined,
    endsAt: event.endsAt ?? undefined,
    registrations: event.stats?.registrations ?? event._count?.registrations ?? undefined,
    compareAtPrice: isPast ? undefined : (staticMatch?.compareAtPrice ?? deriveCompareAtPrice(event.priceInPaise)),
    finishers:
      event.finishers != null ? event.finishers
        : apiFinishers && apiFinishers > 0 ? apiFinishers
        : (staticMatch?.finishers ?? undefined),
    verifiedResults:
      event.verifiedResults != null ? event.verifiedResults
        : apiVerified && apiVerified > 0 ? apiVerified
        : (staticMatch?.verifiedResults ?? undefined),
    cities: event.cities != null ? event.cities : (staticMatch?.cities ?? undefined),
    resultNote: event.resultNote ?? staticMatch?.resultNote ?? undefined,
  };
}

/** Server or client: fetch one event by slug, fallback to static catalog. */
export async function fetchEventBySlug(slug: string): Promise<PublicEvent | null> {
  try {
    // Cached for a minute: the event page is served from the CDN and rebuilt in
    // the background, instead of running the server on every visit.
    const response = await fetch(getApiUrl(`/api/events/${encodeURIComponent(slug)}`), {
      next: { revalidate: 60 },
    });
    if (response.ok) {
      const json = (await response.json()) as { data: ApiEvent };
      if (json.data) {
        return mapApiEventToPublic(json.data);
      }
    }
  } catch {
    // offline / API down
  }

  return getEventBySlug(slug) ?? null;
}

/** Fetch open/upcoming events for home & previews. Featured first when set by admin. */
export async function fetchOpenEvents(options?: {
  homeFeaturedFirst?: boolean;
  limit?: number;
}): Promise<PublicEvent[]> {
  const limit = options?.limit;
  try {
    const response = await fetch(getApiUrl("/api/events?scope=open"), {
      cache: "no-store",
    });
    if (response.ok) {
      const json = (await response.json()) as { data: ApiEvent[] };
      if (Array.isArray(json.data) && json.data.length > 0) {
        let rows = [...json.data];
        if (options?.homeFeaturedFirst) {
          rows.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
        }
        if (limit != null) {
          rows = rows.slice(0, limit);
        }
        return rows.map((event) => mapApiEventToPublic(event, "upcoming"));
      }
    }
  } catch {
    // fallback
  }

  const fallback = allPublicEvents.filter((event) => event.status === "upcoming");
  return limit != null ? fallback.slice(0, limit) : fallback;
}

/** Server-side fetch grouped upcoming + past events for /events catalog. */
export async function fetchGroupedEvents(): Promise<{
  upcoming: PublicEvent[];
  past: PublicEvent[];
}> {
  try {
    const response = await fetch(getApiUrl("/api/events?group=true"), {
      cache: "no-store",
    });
    if (response.ok) {
      const json = (await response.json()) as {
        data?: { upcoming?: ApiEvent[]; past?: ApiEvent[] };
      };
      const upcomingApi = json.data?.upcoming ?? [];
      const pastApi = json.data?.past ?? [];
      if (upcomingApi.length > 0 || pastApi.length > 0) {
        return {
          upcoming: upcomingApi.map((event) => mapApiEventToPublic(event, "upcoming")),
          past: pastApi.map((event) => mapApiEventToPublic(event, "past")),
        };
      }
    }
  } catch {
    // fallback
  }

  return {
    upcoming: allPublicEvents.filter((event) => event.status === "upcoming"),
    past: allPublicEvents.filter((event) => event.status === "past"),
  };
}

export type HomeMoment = {
  id?: string;
  title: string;
  meta: string;
  image: string;
};

export type HomeTestimonial = {
  id?: string;
  name: string;
  role: string;
  city?: string | null;
  quote: string;
  rating: number;
};

export async function fetchHomeContent(): Promise<{
  moments: HomeMoment[];
  testimonials: HomeTestimonial[];
}> {
  try {
    const response = await fetch(getApiUrl("/api/content/home"), {
      next: { revalidate: 300 },
    });
    if (response.ok) {
      const json = (await response.json()) as {
        data: { moments: HomeMoment[]; testimonials: HomeTestimonial[] };
      };
      return {
        moments: (json.data?.moments ?? []).map((m) => ({ ...m, image: fixLegacyImage(m.image) })),
        testimonials: json.data?.testimonials ?? [],
      };
    }
  } catch {
    // fallback empty → components use static defaults
  }
  return { moments: [], testimonials: [] };
}

export async function fetchGalleryContent(category?: string) {
  try {
    const qs = category && category !== "All" ? `?category=${encodeURIComponent(category)}` : "";
    const response = await fetch(getApiUrl(`/api/content/gallery${qs}`), {
      next: { revalidate: 30 },
    });
    if (response.ok) {
      const json = await response.json();
      const rows = (json.data ?? []) as Array<{ image: string }>;
      for (const row of rows) row.image = fixLegacyImage(row.image);
      return rows as Array<{
        id: string;
        title: string;
        event: string;
        location: string;
        date: string;
        category: string;
        image: string;
        meta?: string | null;
      }>;
    }
  } catch {
    // fallback
  }
  return null;
}
