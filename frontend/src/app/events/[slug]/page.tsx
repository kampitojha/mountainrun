import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Sparkles, Trophy } from "lucide-react";
import { PageShell } from "../../components/app-shell";
import { allPublicEvents } from "../../data/events";
import { fetchEventBySlug } from "../../../lib/events-api";
import { EventHero } from "./event-hero";
import { EventStats } from "./event-stats";
import { EventHow } from "./event-how";
import { EventSelect } from "./event-select";
import { EventCompare } from "./event-compare";
import { EventFaq } from "./faq-accordion";
import { EventStickyCta } from "./sticky-cta-bar";
import { Reveal, SectionHeader } from "./reveal";
import { EventBanner } from "./event-banner";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://mountainrun.in";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const event = await fetchEventBySlug(slug);
  if (!event) return { title: "Event Not Found" };

  const isPast = event.status === "past";
  const metaTitle = `${event.name} 2026 | ${event.distance} Virtual Run & Marathon — Mountain Run`;
  const metaDescription = isPast
    ? `View verified results and recap for ${event.name}. Over ${event.finishers ?? 0}+ finishers across ${event.cities ?? 50}+ cities in India. Browse leaderboards and rewards.`
    : `Register for ${event.name} (${event.distance}). Run anywhere in India, verify GPS run proof with Strava, Nike Run Club or Garmin, and claim an authentic heavy 3D metal finisher medal, custom DRI-FIT t-shirt & verified e-certificate. Entry: ${event.price}. Free doorstep delivery.`;

  const primaryImage = event.medalImageUrl || event.bannerImageUrl || "/og-image.png";

  return {
    title: metaTitle,
    description: metaDescription,
    keywords: [
      event.name,
      `${event.name} 2026`,
      `${event.name} virtual run`,
      `${event.name} marathon`,
      `${event.name} registration`,
      `${event.name} medal`,
      event.distance,
      "virtual run India",
      "virtual marathon India",
      "virtual running events 2026",
      "5K virtual run with medal",
      "10K virtual run with medal",
      "21K virtual run with medal",
      "half marathon virtual run",
      "virtual run with medal and certificate",
      "virtual run with t shirt",
      "virtual run registration",
      "finisher medal virtual run",
      "GPS verified running India",
      "strava virtual marathon india",
      "garmin running challenges",
      "virtual fitness challenge India",
      "running certificate with qr code",
      "virtual run free delivery",
    ],
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      url: `/events/${slug}`,
      type: "website",
      images: [
        {
          url: primaryImage,
          width: 1200,
          height: 630,
          alt: `${event.name} - Finisher Medal & Virtual Run`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: metaTitle,
      description: metaDescription,
      images: [primaryImage],
    },
    alternates: { canonical: `${SITE_URL}/events/${slug}` },
  };
}

export function generateStaticParams() {
  return allPublicEvents.map((event) => ({ slug: event.slug }));
}

export const dynamicParams = true;

// Served from the CDN and refreshed in the background every minute, instead of
// rendering on the server for every visitor.
export const revalidate = 60;

export default async function EventDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await fetchEventBySlug(slug);
  if (!event) notFound();

  const isPast = event.status === "past";
  const primaryImage = new URL(
    event.medalImageUrl || event.bannerImageUrl || "/og-image.png",
    SITE_URL,
  ).toString();

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: SITE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Virtual Running Events",
        item: `${SITE_URL}/events`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: event.name,
        item: `${SITE_URL}/events/${slug}`,
      },
    ],
  };

  const sportsEventSchema = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: `${event.name} 2026`,
    alternateName: `${event.name} Virtual Marathon & Running Challenge`,
    description: event.description || event.highlight,
    url: `${SITE_URL}/events/${slug}`,
    image: primaryImage,
    startDate: event.date,
    sport: "Running",
    location: {
      "@type": "VirtualLocation",
      url: `${SITE_URL}/events/${slug}`,
      name: "Online / Virtual (Pan-India)",
    },
    organizer: {
      "@type": "SportsOrganization",
      name: "Mountain Run",
      url: SITE_URL,
      logo: `${SITE_URL}/logo-mark.svg`,
    },
    offers: {
      "@type": "Offer",
      price: event.price.replace(/[^\d]/g, "") || "399",
      priceCurrency: "INR",
      url: `${SITE_URL}/events/${slug}`,
      availability: isPast ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
      validFrom: "2026-01-01",
    },
    eventStatus: isPast ? "https://schema.org/EventMovedOnline" : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
  };

  const eventFaqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `How do I participate in ${event.name}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Register on Mountain Run, choose your distance (${event.distance}), run anywhere using any GPS tracking app (Strava, Nike Run Club, Garmin, Apple Fitness), and upload your activity screenshot to claim your heavy metal finisher medal and verified digital certificate.`,
        },
      },
      {
        "@type": "Question",
        name: `When will I receive my physical finisher medal for ${event.name}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: "Finisher medals and performance t-shirts are dispatched via tracked courier (BlueDart, Delhivery, India Post) to your doorstep within 7-10 business days after your GPS run proof is verified.",
        },
      },
      {
        "@type": "Question",
        name: "Can I run on a treadmill or outdoors for this virtual race?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes, you can run outdoors with any GPS app or indoors on a treadmill (by uploading a clear photo of the treadmill console showing total distance and elapsed time).",
        },
      },
      {
        "@type": "Question",
        name: `What rewards are included with registration in ${event.name}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Every registration in ${event.name} includes an authentic heavy 3D metal finisher medal, custom dri-fit event t-shirt, official QR-verified certificate, national leaderboard placement, and 100% free delivery across India.`,
        },
      },
    ],
  };

  return (
    <PageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(sportsEventSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(eventFaqSchema) }}
      />

      {isPast ? (
        <>
          <EventHero event={event} isPast />
          <EventStats />

          <section
            className="section relative overflow-hidden"
            style={{
              background:
                "radial-gradient(ellipse 70% 60% at 50% 0%, color-mix(in srgb, var(--sage) 10%, transparent) 0%, transparent 60%), var(--background)",
            }}
          >
            <div className="container-page text-center">
              <Reveal>
                <div className="mx-auto flex max-w-2xl flex-col items-center gap-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-(--line) bg-(--panel) px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-(--muted)">
                    <Sparkles className="h-3.5 w-3.5 text-(--sage)" />
                    {event.name} - finished
                  </span>
                  <h2 className="heading text-(--foreground)">{event.name} recap</h2>
                  <p className="lede max-w-lg">{event.highlight}</p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <Link
                      className="btn btn-secondary gap-2 text-sm font-bold"
                      href={`/leaderboard?event=${encodeURIComponent(event.slug)}`}
                    >
                      <Trophy className="h-4 w-4 text-amber-500" />
                      View Official Leaderboard
                    </Link>
                    <Link className="btn btn-gold gap-2 text-sm" href="/events">
                      Join the next event
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </Reveal>
            </div>
          </section>
        </>
      ) : (
        <>
          <EventHero event={event} isPast={false} />
          {event.bannerImageUrl && <EventBanner imageUrl={event.bannerImageUrl} altText={`${event.name} Banner`} />}
          <EventSelect event={event} />
          <EventStats />
          <EventHow event={event} />
          <EventCompare />

          <section className="section border-b border-(--line)">
            <div className="container-page">
              <SectionHeader
                eyebrow="Questions"
                title={
                  <>
                    Everything you need to <span className="text-gradient-premium">know</span>
                  </>
                }
                lead="If it's not covered here, our team is one WhatsApp message away."
              />
              <div className="mt-10 sm:mt-14">
                <EventFaq />
              </div>
            </div>
          </section>

          <EventStickyCta price={event.price} compareAtPrice={event.compareAtPrice || "Rs. 500"} slug={event.slug} />
        </>
      )}
    </PageShell>
  );
}