"use client";

/*
 * Indian Navy Day Virtual Run 2026 — Finisher Certificate
 *
 * The whole certificate is ONE vector SVG drawn on a fixed design canvas
 * (1600×1131 landscape / 1131×1600 portrait). The browser scales it to any
 * width, so phones, tablets, desktops, print and the downloaded PNG all show
 * exactly the same layout — nothing can wrap, overflow or overlap.
 *
 * Download = the same SVG serialised with its fonts embedded, rasterised to a
 * 2× PNG (3200×2262). The QR code is generated locally (no network), so it
 * can never go missing from the export.
 */

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import qrcode from "qrcode-generator";

export type NavyCertificateData = {
  certificateNumber: string;
  status: string;
  runnerName: string;
  event: string;
  distance: string;
  activityType?: string | null;
  bibNumber: string;
  finishTimeSeconds?: number | null;
  issuedAt: string | null;
  pdfUrl?: string | null;
  verified?: boolean;
};

/* ───────────────────────── constants ───────────────────────── */

const SITE_ORIGIN = "https://mountainrun.in";
const EVENT_PERIOD = "4 – 10 DEC 2026";

const NAVY = "#0b2a5b";
const NAVY_DEEP = "#061a3d";
const INK = "#1b3358";
const GOLD = "#c8961e";

const FONT_FILES = {
  anton: "/fonts/certificate/cert-anton.woff2",
  sans: "/fonts/certificate/cert-sans.woff2",
  script: "/fonts/certificate/cert-script.woff2",
  signature: "/fonts/certificate/cert-signature.woff2",
} as const;

const F_TITLE = "'MRC Anton', 'Anton', 'Oswald', Impact, sans-serif";
const F_SANS = "'MRC Sans', 'Montserrat', 'Segoe UI', Arial, sans-serif";
const F_SCRIPT = "'MRC Script', 'Great Vibes', 'Segoe Script', cursive";
const F_SIGN = "'MRC Signature', 'Alex Brush', 'Segoe Script', cursive";
const F_NAME_FALLBACK =
  "'MRC Sans', 'Noto Sans Devanagari', 'Nirmala UI', 'Noto Sans', 'Segoe UI', Arial, sans-serif";

function fontFaceCss(src: Record<keyof typeof FONT_FILES, string>) {
  return `
@font-face{font-family:'MRC Anton';src:url('${src.anton}') format('woff2');font-weight:400;font-display:block}
@font-face{font-family:'MRC Sans';src:url('${src.sans}') format('woff2');font-weight:100 900;font-display:block}
@font-face{font-family:'MRC Script';src:url('${src.script}') format('woff2');font-weight:400;font-display:block}
@font-face{font-family:'MRC Signature';src:url('${src.signature}') format('woff2');font-weight:400;font-display:block}`;
}

/* ───────────────────────── data helpers ───────────────────────── */

function cleanText(v: string | null | undefined) {
  return (v ?? "").replace(/[[\]{}<>]/g, "").replace(/\s+/g, " ").trim();
}

function formatFinishTime(seconds: number | null | undefined): string | null {
  if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) return null;
  const total = Math.round(seconds);
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const hms = [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
  return d > 0 ? `${d}D ${hms}` : hms;
}

function formatDistance(raw: string | undefined) {
  const clean = cleanText(raw).toUpperCase();
  if (!clean) return "—";
  const m = clean.match(/^(\d+(?:\.\d+)?)\s*(KM|K|KMS|MI|MILES?)?\b/);
  if (m) {
    const num = String(Number(m[1])); // "5.00" → "5", "10.50" → "10.5"
    const unit = m[2] && m[2].startsWith("M") ? "MI" : "KM";
    return `${num} ${unit}`;
  }
  return clean.length > 12 ? `${clean.slice(0, 11)}…` : clean;
}

type Activity = "running" | "walking" | "cycling";
function getActivity(activityType?: string | null, distance?: string): Activity {
  const raw = `${activityType ?? ""} ${distance ?? ""}`.toLowerCase();
  if (raw.includes("cycl") || raw.includes("ride") || raw.includes("bike")) return "cycling";
  if (raw.includes("walk")) return "walking";
  return "running";
}

const LATIN_ONLY = /^[\u0000-ɏḀ-ỿ‘-‟]*$/;

function formatName(raw: string) {
  let name = cleanText(raw);
  if (!name) return { name: "Finisher", latin: true };
  const latin = LATIN_ONLY.test(name);
  // Script fonts look broken in ALL CAPS — normalise single-case names to Title Case.
  if (latin && (name === name.toUpperCase() || name === name.toLowerCase())) {
    name = name.toLowerCase().replace(/(^|[\s\-'.])(\p{L})/gu, (_, p: string, c: string) => p + c.toUpperCase());
  }
  return { name, latin };
}

function formatIssued(iso: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
}

function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

/** Rough width of a string so text can be fitted before web fonts load (SSR). */
function estimateWidth(text: string, size: number, em: number) {
  return text.length * size * em;
}

/* ───────────────────────── layout ───────────────────────── */

type Box = { x: number; w: number };
type Layout = {
  W: number;
  H: number;
  cx: number;
  flag: { x: number; y: number; s: number };
  badge: { x: number; y: number; s: number };
  logoY: number;
  brandY: number;
  titleY: number;
  titleLen: number;
  ribbonY: number;
  dividerY: number;
  goldY: number;
  certifyY: number;
  nameY: number;
  nameMaxW: number;
  nameMaxSize: number;
  lineY: number;
  lineHalf: number;
  completedY: number;
  eventY: number;
  boxesY: number;
  boxes: [Box, Box, Box];
  qr: { x: number; y: number; size: number };
  emblem: { cx: number; cy: number };
  sig: { cx: number; y: number };
  sea: { y: number };
  ship: { x: number; y: number; s: number };
  heli: { x: number; y: number; s: number };
  sailors: { x: number; y: number; s: number };
  wave: string;
  waveLine: string;
  footerY: number;
  footerPad: number;
};

const LANDSCAPE: Layout = {
  W: 1600,
  H: 1131,
  cx: 800,
  flag: { x: 0, y: 0, s: 1 },
  badge: { x: 1318, y: 62, s: 1 },
  logoY: 54,
  brandY: 150,
  titleY: 270,
  titleLen: 720,
  ribbonY: 292,
  dividerY: 374,
  goldY: 402,
  certifyY: 512,
  nameY: 618,
  nameMaxW: 760,
  nameMaxSize: 112,
  lineY: 648,
  lineHalf: 330,
  completedY: 692,
  eventY: 742,
  boxesY: 772,
  boxes: [
    { x: 390, w: 240 },
    { x: 640, w: 260 },
    { x: 910, w: 300 },
  ],
  qr: { x: 470, y: 884, size: 104 },
  emblem: { cx: 800, cy: 944 },
  sig: { cx: 1110, y: 930 },
  sea: { y: 0 },
  ship: { x: 14, y: 560, s: 1 },
  heli: { x: 1236, y: 372, s: 1 },
  sailors: { x: 1262, y: 556, s: 1 },
  wave: "M0,1010 C450,1090 1250,1085 1600,940 L1600,1131 L0,1131 Z",
  waveLine: "M0,1010 C450,1090 1250,1085 1600,940",
  footerY: 1082,
  footerPad: 152,
};

const PORTRAIT: Layout = {
  W: 1131,
  H: 1600,
  cx: 565.5,
  flag: { x: 0, y: 0, s: 0.78 },
  badge: { x: 930, y: 56, s: 0.78 },
  logoY: 70,
  brandY: 168,
  titleY: 330,
  titleLen: 700,
  ribbonY: 352,
  dividerY: 436,
  goldY: 466,
  certifyY: 606,
  nameY: 730,
  nameMaxW: 880,
  nameMaxSize: 108,
  lineY: 762,
  lineHalf: 360,
  completedY: 812,
  eventY: 866,
  boxesY: 908,
  boxes: [
    { x: 120, w: 270 },
    { x: 400, w: 280 },
    { x: 690, w: 320 },
  ],
  qr: { x: 150, y: 1046, size: 112 },
  emblem: { cx: 565.5, cy: 1110 },
  sig: { cx: 880, y: 1092 },
  sea: { y: 520 },
  ship: { x: 10, y: 1150, s: 0.66 },
  heli: { x: 640, y: 1226, s: 0.6 },
  sailors: { x: 880, y: 1176, s: 0.68 },
  wave: "M0,1470 C330,1540 800,1540 1131,1420 L1131,1600 L0,1600 Z",
  waveLine: "M0,1470 C330,1540 800,1540 1131,1420",
  footerY: 1558,
  footerPad: 140,
};

/* ───────────────────────── small art pieces ───────────────────────── */

function AshokaChakra({ cx, cy, r, color = "#0a3a8c" }: { cx: number; cy: number; r: number; color?: string }) {
  const spokes = Array.from({ length: 24 }, (_, i) => {
    const a = (i * Math.PI * 2) / 24;
    return (
      <line
        key={i}
        x1={cx}
        y1={cy}
        x2={cx + Math.cos(a) * r}
        y2={cy + Math.sin(a) * r}
        stroke={color}
        strokeWidth={r * 0.045}
      />
    );
  });
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={r * 0.1} />
      {spokes}
      <circle cx={cx} cy={cy} r={r * 0.16} fill={color} />
    </g>
  );
}

function AnchorIcon({ x, y, s, color, width = 5 }: { x: number; y: number; s: number; color: string; width?: number }) {
  // local box 60×72, origin top-left
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="30" cy="8" r="6" />
      <line x1="30" y1="14" x2="30" y2="64" />
      <line x1="16" y1="24" x2="44" y2="24" />
      <path d="M7 44 Q10 64 30 64 Q50 64 53 44" />
      <path d="M2 50 L7 42 L14 48" />
      <path d="M58 50 L53 42 L46 48" />
    </g>
  );
}

function ActivityFigure({ activity, x, y, s, color }: { activity: Activity; x: number; y: number; s: number; color: string }) {
  const common = { fill: "none", stroke: color, strokeWidth: 8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {activity === "cycling" ? (
        <>
          <circle cx="58" cy="14" r="9" fill={color} />
          <circle cx="22" cy="76" r="17" {...common} strokeWidth={6} />
          <circle cx="80" cy="76" r="17" {...common} strokeWidth={6} />
          <path d="M22 76 L44 50 L70 50 L80 76 M44 50 L54 76 L22 76 M68 42 L72 50" {...common} strokeWidth={5} />
          <path d="M55 26 L42 46 L54 62 L52 76 M54 30 L68 42" {...common} />
        </>
      ) : activity === "walking" ? (
        <>
          <circle cx="50" cy="12" r="9" fill={color} />
          <path d="M50 26 L48 56 M48 56 L60 72 L60 92 M48 56 L40 74 L32 90 M50 32 L62 46 L64 58 M50 32 L38 46 L36 58" {...common} />
        </>
      ) : (
        <>
          <circle cx="62" cy="12" r="9" fill={color} />
          <path d="M58 26 L46 54 M46 54 L62 66 L58 90 M46 54 L34 72 L16 76 M56 32 L70 44 L82 38 M56 32 L42 38 L32 30" {...common} />
        </>
      )}
    </g>
  );
}

function StopwatchIcon({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round">
      <circle cx="50" cy="56" r="36" />
      <line x1="42" y1="10" x2="58" y2="10" />
      <line x1="50" y1="10" x2="50" y2="20" />
      <line x1="78" y1="26" x2="84" y2="20" />
      <path d="M50 34 L50 56 L64 66" />
    </g>
  );
}

function CalendarIcon({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  const dots = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) dots.push(<rect key={`${r}-${c}`} x={24 + c * 15} y={46 + r * 13} width="8" height="7" rx="1.5" fill={color} />);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="12" y="20" width="76" height="70" rx="8" fill="none" stroke={color} strokeWidth="6" />
      <rect x="12" y="20" width="76" height="16" fill={color} />
      <line x1="30" y1="10" x2="30" y2="26" stroke={color} strokeWidth="6" strokeLinecap="round" />
      <line x1="70" y1="10" x2="70" y2="26" stroke={color} strokeWidth="6" strokeLinecap="round" />
      {dots}
    </g>
  );
}

function BibIcon({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="10" y="20" width="80" height="66" rx="8" fill="none" stroke={color} strokeWidth="6" />
      <circle cx="22" cy="32" r="3.5" fill={color} />
      <circle cx="78" cy="32" r="3.5" fill={color} />
      <text x="50" y="76" textAnchor="middle" fontFamily={F_TITLE} fontSize="40" fill={color}>
        #
      </text>
    </g>
  );
}

function MountainMark({ cx, y, color }: { cx: number; y: number; color: string }) {
  // brand mountain mark, local 48×48 scaled to ~150×60
  return (
    <g transform={`translate(${cx - 84} ${y}) scale(3.5 1.6)`}>
      <path d="M6 38 L17 18 L25 31 L34 14 L42 38 Z" fill={color} />
      <path d="M17 18 L13.5 24.5 L17 23 L20 25 Z M34 14 L30 21.5 L34 20 L37.5 22 Z" fill="#ffffff" />
      <path d="M2 38 L46 38" stroke={color} strokeWidth="1.2" />
    </g>
  );
}

function FlagBars({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="56" height="9" fill="#FF9933" />
      <rect y="9" width="56" height="9" fill="#ffffff" />
      <rect y="18" width="56" height="9" fill="#138808" />
      <circle cx="28" cy="13.5" r="3.4" fill="none" stroke="#0a3a8c" strokeWidth="1" />
      <rect width="56" height="27" fill="none" stroke="#0b2a5b" strokeOpacity="0.18" />
    </g>
  );
}

/* ───────────────────────── scenery ───────────────────────── */

function TricolourWave({ id, x, y, s }: { id: string; x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} mask={`url(#${id}-flagfade)`}>
      <path d="M0,0 H470 C420,70 260,140 0,190 Z" fill="#FF9933" />
      <path d="M0,190 C260,140 420,70 470,0 H560 C480,120 300,260 0,330 Z" fill="#ffffff" />
      <path d="M0,330 C300,260 480,120 560,0 H650 C540,170 330,380 0,470 Z" fill="#138808" />
      {/* fabric folds */}
      <path d="M0,0 H650 C540,170 330,380 0,470 Z" fill={`url(#${id}-folds)`} />
      <AshokaChakra cx={338} cy={146} r={40} />
    </g>
  );
}

function NavyBadge({ id, x, y, s }: { id: string; x: number; y: number; s: number }) {
  // Commemorative MountainRun badge (deliberately NOT an official naval crest/emblem).
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <defs>
        <path id={`${id}-ringpath`} d="M110,110 m-82,0 a82,82 0 1,1 164,0 a82,82 0 1,1 -164,0" />
      </defs>
      <circle cx="110" cy="110" r="104" fill={`url(#${id}-gold)`} />
      <circle cx="110" cy="110" r="96" fill={NAVY_DEEP} />
      <circle cx="110" cy="110" r="96" fill="none" stroke="#f3d27a" strokeWidth="2" strokeDasharray="2 5" />
      <text fontFamily={F_SANS} fontWeight={800} fontSize="15" fill="#f3d27a">
        <textPath href={`#${id}-ringpath`} startOffset="0" textLength="500" lengthAdjust="spacing">
          ★ MOUNTAINRUN.IN ★ VIRTUAL RUN 2026 ★ INDIAN NAVY DAY
        </textPath>
      </text>
      <circle cx="110" cy="110" r="64" fill="#0f3b7a" stroke="#f3d27a" strokeWidth="2.5" />
      <AnchorIcon x={74} y={70} s={1.2} color="#f6d77a" width={6} />
      {/* ribbon */}
      <path d="M8 200 L36 190 L36 236 L8 246 L20 223 Z" fill="#9c6b12" />
      <path d="M212 200 L184 190 L184 236 L212 246 L200 223 Z" fill="#9c6b12" />
      <path d="M30 186 Q110 172 190 186 L190 232 Q110 218 30 232 Z" fill={`url(#${id}-gold)`} stroke="#8a5a0b" strokeWidth="1.5" />
      <text x="110" y="217" textAnchor="middle" fontFamily={F_TITLE} fontSize="27" letterSpacing="2" fill={NAVY_DEEP}>
        NAVY DAY
      </text>
    </g>
  );
}

function Warship({ id, x, y, s }: { id: string; x: number; y: number; s: number }) {
  // local box ~540×320, waterline at y≈292
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* mast + radar */}
      <path d="M250 150 L256 34 L262 150 Z" fill="#4a6386" />
      <line x1="226" y1="66" x2="286" y2="66" stroke="#4a6386" strokeWidth="4" />
      <line x1="234" y1="92" x2="278" y2="92" stroke="#4a6386" strokeWidth="4" />
      <circle cx="256" cy="46" r="13" fill="#dfe8f2" stroke="#4a6386" strokeWidth="3" />
      <rect x="236" y="104" width="40" height="8" rx="2" fill="#2f4767" />
      {/* tricolour pennant */}
      <path d="M256 34 L256 12" stroke="#4a6386" strokeWidth="2.5" />
      <rect x="256" y="12" width="26" height="5" fill="#FF9933" />
      <rect x="256" y="17" width="26" height="5" fill="#ffffff" />
      <rect x="256" y="22" width="26" height="5" fill="#138808" />
      {/* superstructure */}
      <path d="M196 150 L320 150 L330 190 L186 190 Z" fill={`url(#${id}-steel)`} />
      <rect x="208" y="160" width="100" height="10" rx="2" fill="#0b1f3d" />
      <path d="M120 190 L360 190 L372 236 L108 236 Z" fill={`url(#${id}-steel)`} />
      <path d="M330 164 L370 164 L378 236 L326 236 Z" fill="#5a7396" />
      <rect x="332" y="156" width="40" height="10" rx="2" fill="#2f4767" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={130 + i * 24} y="206" width="12" height="8" rx="1.5" fill="#0b1f3d" opacity="0.85" />
      ))}
      {/* gun */}
      <path d="M410 228 Q424 210 444 214 L450 232 Z" fill="#4a6386" />
      <line x1="440" y1="218" x2="490" y2="204" stroke="#3a5274" strokeWidth="5" strokeLinecap="round" />
      {/* stern deck + helipad */}
      <rect x="40" y="226" width="68" height="10" fill="#4a6386" />
      {/* hull */}
      <path d="M22 236 L478 236 L528 212 L500 264 Q488 292 460 294 L66 294 Q38 292 28 268 Z" fill={`url(#${id}-hull)`} />
      <path d="M30 252 L508 246" stroke="#a9bdd6" strokeWidth="2" opacity="0.7" />
      <text x="456" y="278" fontFamily={F_TITLE} fontSize="26" fill="#ffffff" opacity="0.9">
        26
      </text>
      {/* bow spray */}
      <path d="M500 270 Q536 262 560 282 Q530 280 512 292 Z" fill="#ffffff" opacity="0.85" />
    </g>
  );
}

function Helicopter({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity="0.92">
      <line x1="10" y1="22" x2="240" y2="14" stroke="#33496a" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="116" y="16" width="10" height="16" fill="#33496a" />
      <path d="M70 46 Q74 30 112 30 L150 30 Q186 32 196 52 Q198 72 170 76 L96 76 Q70 74 70 46 Z" fill="#4f6788" />
      <path d="M80 46 Q84 36 104 36 L112 36 L112 56 L82 56 Z" fill="#c8dbef" />
      <path d="M160 40 L230 46 L232 54 L168 58 Z" fill="#4f6788" />
      <path d="M228 34 L240 62" stroke="#33496a" strokeWidth="3" strokeLinecap="round" />
      <path d="M96 76 L92 90 M164 76 L168 90 M80 92 L184 92" stroke="#33496a" strokeWidth="4" strokeLinecap="round" fill="none" />
    </g>
  );
}

function SalutingSailors({ x, y, s }: { x: number; y: number; s: number }) {
  const C = "#3d6b9f";
  const sailor = (dx: number, sc: number, key: number) => (
    <g key={key} transform={`translate(${dx} ${(1 - sc) * 300}) scale(${sc})`}>
      {/* cap */}
      <ellipse cx="60" cy="36" rx="25" ry="8" fill="#eef4fb" />
      <rect x="44" y="36" width="32" height="8" rx="2" fill={C} />
      {/* head + neck */}
      <circle cx="60" cy="58" r="16" fill={C} />
      <rect x="53" y="70" width="14" height="12" fill={C} />
      {/* torso */}
      <path d="M24 98 Q28 80 60 80 Q92 80 96 98 L100 222 L20 222 Z" fill={C} />
      {/* saluting right arm: shoulder → elbow → brow */}
      <path d="M90 92 L118 74 L80 46" fill="none" stroke={C} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
      {/* left arm at side */}
      <path d="M30 94 L22 168" fill="none" stroke={C} strokeWidth="15" strokeLinecap="round" />
      {/* legs */}
      <path d="M24 222 L30 300 L56 300 L60 238 L64 300 L90 300 L96 222 Z" fill={C} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity="0.4">
      {sailor(0, 0.84, 1)}
      {sailor(100, 0.92, 2)}
      {sailor(206, 1, 3)}
      <g stroke={C} strokeWidth="4" fill="none">
        <path d="M-30 252 L340 236" />
        <path d="M-30 280 L340 266" />
        <path d="M0 246 L0 300 M110 242 L110 300 M220 238 L220 300 M320 236 L320 300" strokeWidth="3" />
      </g>
    </g>
  );
}

function Sea({ id, y, children }: { id: string; y: number; children?: React.ReactNode }) {
  return (
    <g transform={`translate(0 ${y})`} mask={`url(#${id}-seafade)`}>
      <path d="M0,800 C120,780 220,820 340,800 S560,780 700,805 S920,830 1060,810 L1060,1131 L0,1131 Z" fill="#9fc4e6" opacity="0.75" />
      <path d="M0,848 C140,826 260,868 400,848 S640,828 780,854 S1000,878 1100,858 L1100,1131 L0,1131 Z" fill="#5a8fc8" />
      {children}
      <path d="M0,900 C150,880 300,930 460,904 S760,878 920,910 L920,1131 L0,1131 Z" fill="#2b62a3" />
      <g fill="none" stroke="#ffffff" strokeLinecap="round">
        <path d="M0,848 C140,826 260,868 400,848 S640,828 780,854" strokeWidth="3" opacity="0.65" />
        <path d="M0,900 C150,880 300,930 460,904 S760,878 920,910" strokeWidth="4" opacity="0.75" />
        <path d="M40,940 C120,930 180,955 260,944" strokeWidth="2.5" opacity="0.5" />
        <path d="M300,962 C380,950 450,972 540,958" strokeWidth="2.5" opacity="0.45" />
      </g>
    </g>
  );
}

function CornerOrnament({ transform, id }: { transform: string; id: string }) {
  return (
    <g transform={transform} fill="none" stroke={`url(#${id}-gold)`} strokeLinecap="round">
      <path d="M0 96 V18 Q0 0 18 0 H96" strokeWidth="6" />
      <path d="M12 74 V30 Q12 12 30 12 H74" strokeWidth="2.5" />
      <path d="M26 26 q18 2 18 18 q-14 0 -18 -18 z" fill={`url(#${id}-gold)`} strokeWidth="1" />
      <circle cx="96" cy="0" r="4" fill={`url(#${id}-gold)`} />
      <circle cx="0" cy="96" r="4" fill={`url(#${id}-gold)`} />
    </g>
  );
}

function Laurel({ id, cx, cy, activity }: { id: string; cx: number; cy: number; activity: Activity }) {
  const leaves = (side: 1 | -1) =>
    Array.from({ length: 8 }, (_, i) => {
      const a = ((110 + i * 18) * Math.PI) / 180; // 110° → 236°
      const r = 62;
      const lx = cx + side * Math.cos(a) * -r;
      const ly = cy - Math.sin(a) * -r;
      const rot = side * ((110 + i * 18) - 90 + 30);
      return <ellipse key={`${side}-${i}`} cx={lx} cy={ly} rx="15" ry="6.5" transform={`rotate(${-rot} ${lx} ${ly})`} fill={`url(#${id}-gold)`} />;
    });
  return (
    <g>
      <path d={`M${cx - 30} ${cy + 56} Q${cx - 74} ${cy + 24} ${cx - 58} ${cy - 42}`} stroke={GOLD} strokeWidth="3" fill="none" />
      <path d={`M${cx + 30} ${cy + 56} Q${cx + 74} ${cy + 24} ${cx + 58} ${cy - 42}`} stroke={GOLD} strokeWidth="3" fill="none" />
      {leaves(1)}
      {leaves(-1)}
      <g stroke={GOLD} strokeWidth="3" strokeLinecap="round" opacity="0.8">
        <line x1={cx - 44} y1={cy - 4} x2={cx - 22} y2={cy - 4} />
        <line x1={cx - 48} y1={cy + 10} x2={cx - 26} y2={cy + 10} />
      </g>
      <ActivityFigure activity={activity} x={cx - 34} y={cy - 46} s={0.7} color={NAVY} />
      {[-26, 0, 26].map((dx, i) => (
        <path
          key={dx}
          transform={`translate(${cx + dx} ${cy + 66 + (i === 1 ? 4 : 0)}) scale(${i === 1 ? 1.15 : 0.9})`}
          d="M0,-10 L2.9,-3.1 L10,-3.1 L4.3,1.2 L6.5,8.1 L0,4 L-6.5,8.1 L-4.3,1.2 L-10,-3.1 L-2.9,-3.1 Z"
          fill={`url(#${id}-gold)`}
        />
      ))}
    </g>
  );
}

/* ───────────────────────── QR ───────────────────────── */

function useQrPath(text: string) {
  return useMemo(() => {
    try {
      const qr = qrcode(0, "M");
      qr.addData(text);
      qr.make();
      const n = qr.getModuleCount();
      let d = "";
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
      return { d, n };
    } catch {
      return null;
    }
  }, [text]);
}

/* ───────────────────────── the SVG ───────────────────────── */

type Prepared = {
  name: string;
  nameLatin: boolean;
  distance: string;
  time: string | null;
  bib: string;
  certNo: string;
  issued: string | null;
  activity: Activity;
  verifyUrl: string;
};

type NameFit = { lines: string[]; size: number; squeeze: boolean };

/** Split at the space closest to the middle → two balanced lines. */
function splitName(name: string): [string, string] | null {
  const mid = name.length / 2;
  let best = -1;
  for (let i = 0; i < name.length; i++) if (name[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best > 0 ? [name.slice(0, best), name.slice(best + 1)] : null;
}

const NAME_MIN_ONE_LINE = 66;
const NAME_TWO_LINE_MAX = 60;
const NAME_MIN = 46;

function fitName(name: string, maxW: number, maxSize: number, widthAt: (t: string, size: number) => number): NameFit {
  const w = widthAt(name, maxSize) || 1;
  const one = Math.min(maxSize, (maxSize * maxW) / w);
  if (one >= NAME_MIN_ONE_LINE) return { lines: [name], size: one, squeeze: false };
  const parts = splitName(name);
  if (parts) {
    const wl = Math.max(widthAt(parts[0], maxSize), widthAt(parts[1], maxSize)) || 1;
    const two = Math.min(NAME_TWO_LINE_MAX, (maxSize * maxW) / wl);
    if (two >= NAME_MIN) return { lines: parts, size: two, squeeze: false };
    return { lines: parts, size: NAME_MIN, squeeze: true };
  }
  return one >= NAME_MIN ? { lines: [name], size: one, squeeze: false } : { lines: [name], size: NAME_MIN, squeeze: true };
}

function NameText({ L, p }: { L: Layout; p: Prepared }) {
  const family = p.nameLatin ? F_SCRIPT : F_NAME_FALLBACK;
  const weight = p.nameLatin ? 400 : 700;
  const em = p.nameLatin ? 0.37 : 0.6;
  const [fit, setFit] = useState<NameFit>(() => fitName(p.name, L.nameMaxW, L.nameMaxSize, (t, sz) => estimateWidth(t, sz, em)));

  useEffect(() => {
    let cancelled = false;
    setFit(fitName(p.name, L.nameMaxW, L.nameMaxSize, (t, sz) => estimateWidth(t, sz, em)));
    const measure = async () => {
      try {
        if (document.fonts) await document.fonts.load(`${weight} ${L.nameMaxSize}px ${family.split(",")[0]}`, p.name);
      } catch {
        /* keep estimate */
      }
      if (cancelled) return;
      const ctx = document.createElement("canvas").getContext("2d");
      if (!ctx) return;
      const widthAt = (t: string, sz: number) => {
        ctx.font = `${weight} ${sz}px ${family}`;
        return ctx.measureText(t).width;
      };
      setFit(fitName(p.name, L.nameMaxW, L.nameMaxSize, widthAt));
    };
    void measure();
    return () => {
      cancelled = true;
    };
  }, [p.name, family, weight, em, L.nameMaxSize, L.nameMaxW]);

  const lh = fit.size * 0.95;
  const baselines = fit.lines.length === 2 ? [L.nameY + 6 - lh, L.nameY + 6] : [L.nameY];
  return (
    <g>
      {fit.lines.map((line, i) => (
        <text
          key={i}
          x={L.cx}
          y={baselines[i]}
          textAnchor="middle"
          fontFamily={family}
          fontWeight={weight}
          fontSize={fit.size}
          fill={NAVY_DEEP}
          {...(fit.squeeze ? { textLength: L.nameMaxW, lengthAdjust: "spacingAndGlyphs" } : {})}
        >
          {line}
        </text>
      ))}
    </g>
  );
}

function StatBox({
  box,
  y,
  label,
  value,
  icon,
  id,
}: {
  box: Box;
  y: number;
  label: string;
  value: string;
  icon: React.ReactNode;
  id: string;
}) {
  const h = 82;
  const textX = box.x + 84;
  const avail = box.w - 84 - 16;
  const valueSize = 38;
  const tooWide = estimateWidth(value, valueSize, 0.46) > avail;
  return (
    <g>
      <rect x={box.x} y={y} width={box.w} height={h} rx="12" fill="#ffffff" fillOpacity="0.94" stroke="#7f9cc4" strokeWidth="1.6" filter={`url(#${id}-shadow)`} />
      <rect x={box.x + 5} y={y + 5} width={box.w - 10} height={h - 10} rx="9" fill="none" stroke="#c9d7ea" strokeWidth="1" />
      {icon}
      <text x={textX} y={y + 33} fontFamily={F_SANS} fontWeight={800} fontSize="17" letterSpacing="1.6" fill={INK}>
        {label}
      </text>
      <text
        x={textX}
        y={y + 70}
        fontFamily={F_TITLE}
        fontSize={valueSize}
        fill={NAVY_DEEP}
        {...(tooWide ? { textLength: avail, lengthAdjust: "spacingAndGlyphs" } : {})}
      >
        {value}
      </text>
    </g>
  );
}

function CertificateSvg({
  L,
  p,
  id,
  svgRef,
  fontCss,
}: {
  L: Layout;
  p: Prepared;
  id: string;
  svgRef?: React.Ref<SVGSVGElement>;
  fontCss: string;
}) {
  const qr = useQrPath(p.verifyUrl);
  const { cx } = L;
  const ribbonHalf = 290;
  const goldHalf = 316;
  const goldH = 64;

  const footerLeft = [
    `CERTIFICATE ID: ${truncate(p.certNo || "—", L.W > 1200 ? 26 : 20)}`,
    p.bib ? `BIB: ${truncate(p.bib, 16)}` : null,
    L.W > 1200 && p.issued ? `ISSUED: ${p.issued}` : null,
  ]
    .filter(Boolean)
    .join("   •   ");

  const ix = (b: Box) => b.x + 18;
  const iy = L.boxesY + 15;

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${L.W} ${L.H}`}
      width={L.W}
      height={L.H}
      role="img"
      aria-label={`Indian Navy Day Virtual Run 2026 finisher certificate for ${p.name}`}
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      <style data-cert-fonts="">{fontCss}</style>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#c9e2f6" />
          <stop offset="0.38" stopColor="#f4f9fe" />
          <stop offset="0.72" stopColor="#e3f0fb" />
          <stop offset="1" stopColor="#b9d8f2" />
        </linearGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a5a0b" />
          <stop offset="0.28" stopColor="#d9a933" />
          <stop offset="0.5" stopColor="#fbe7a1" />
          <stop offset="0.74" stopColor="#d4a024" />
          <stop offset="1" stopColor="#8a5a0b" />
        </linearGradient>
        <linearGradient id={`${id}-goldband`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b07a12" />
          <stop offset="0.2" stopColor="#e9bf4f" />
          <stop offset="0.5" stopColor="#fff0b3" />
          <stop offset="0.8" stopColor="#e9bf4f" />
          <stop offset="1" stopColor="#b07a12" />
        </linearGradient>
        <linearGradient id={`${id}-navyband`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0a2550" />
          <stop offset="0.5" stopColor="#1a4c8f" />
          <stop offset="1" stopColor="#0a2550" />
        </linearGradient>
        <linearGradient id={`${id}-title`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14407f" />
          <stop offset="1" stopColor="#071d43" />
        </linearGradient>
        <linearGradient id={`${id}-wave`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0c3470" />
          <stop offset="0.6" stopColor="#071d43" />
          <stop offset="1" stopColor="#0d3a7a" />
        </linearGradient>
        <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8aa1bf" />
          <stop offset="1" stopColor="#566f92" />
        </linearGradient>
        <linearGradient id={`${id}-hull`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4b6688" />
          <stop offset="1" stopColor="#1f3556" />
        </linearGradient>
        <linearGradient id={`${id}-folds`} x1="0" y1="0" x2="1" y2="0.7">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.3" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="0.45" stopColor="#000000" stopOpacity="0.08" />
          <stop offset="0.65" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="0.85" stopColor="#000000" stopOpacity="0.1" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-flagfadeg`} cx="0" cy="0" r="1">
          <stop offset="0.55" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id={`${id}-flagfade`} maskUnits="userSpaceOnUse" x="0" y="0" width="700" height="520">
          <rect x="0" y="0" width="700" height="520" fill={`url(#${id}-flagfadeg)`} />
        </mask>
        <linearGradient id={`${id}-seafadeg`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.42" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.82" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}-seafade`} maskUnits="userSpaceOnUse" x="0" y="0" width="1100" height="1131">
          <rect x="0" y="0" width="1100" height="1131" fill={`url(#${id}-seafadeg)`} />
        </mask>
        <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
        <filter id={`${id}-shadow`} x="-10%" y="-20%" width="120%" height="160%">
          <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#0b2a5b" floodOpacity="0.16" />
        </filter>
        <filter id={`${id}-textshadow`} x="-5%" y="-20%" width="110%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="1.5" floodColor="#061a3d" floodOpacity="0.25" />
        </filter>
      </defs>

      {/* ── background ── */}
      <rect width={L.W} height={L.H} fill={`url(#${id}-sky)`} />
      <g filter={`url(#${id}-blur)`} fill="#ffffff" opacity="0.75">
        <ellipse cx={L.W * 0.78} cy={L.H * 0.18} rx="190" ry="48" />
        <ellipse cx={L.W * 0.9} cy={L.H * 0.32} rx="150" ry="40" />
        <ellipse cx={L.W * 0.2} cy={L.H * 0.42} rx="170" ry="44" />
        <ellipse cx={L.W * 0.55} cy={L.H * 0.06} rx="220" ry="40" />
      </g>
      {/* compass watermark */}
      <g opacity="0.05" transform={`translate(${cx} ${L.nameY - 40})`}>
        <circle r="230" fill="none" stroke={NAVY} strokeWidth="4" />
        <circle r="190" fill="none" stroke={NAVY} strokeWidth="2" strokeDasharray="8 8" />
        <path d="M0 -240 L28 -28 L240 0 L28 28 L0 240 L-28 28 L-240 0 L-28 -28 Z" fill={NAVY} />
      </g>

      <TricolourWave id={id} {...L.flag} />

      {/* ── scenery ── */}
      <Sea id={id} y={L.sea.y}>
        <Warship id={id} x={L.ship.x} y={L.ship.y - L.sea.y} s={L.ship.s} />
      </Sea>
      <Helicopter {...L.heli} />
      <SalutingSailors {...L.sailors} />
      <NavyBadge id={id} {...L.badge} />

      {/* ── header ── */}
      <MountainMark cx={cx} y={L.logoY} color={NAVY} />
      <text x={cx} y={L.brandY} textAnchor="middle" fontFamily={F_SANS} fontWeight={800} fontStyle="italic" fontSize="44" fill={NAVY}>
        MountainRun.in
      </text>
      <FlagBars x={cx - 250} y={L.brandY - 32} />
      <FlagBars x={cx + 194} y={L.brandY - 32} />

      <text
        x={cx}
        y={L.titleY}
        textAnchor="middle"
        fontFamily={F_TITLE}
        fontSize="118"
        textLength={L.titleLen}
        lengthAdjust="spacingAndGlyphs"
        fill={`url(#${id}-title)`}
        filter={`url(#${id}-textshadow)`}
      >
        INDIAN NAVY DAY
      </text>

      {/* navy ribbon */}
      <path
        d={`M${cx - ribbonHalf - 16},${L.ribbonY + 14} Q${cx},${L.ribbonY - 14} ${cx + ribbonHalf + 16},${L.ribbonY + 14} L${cx + ribbonHalf - 14},${L.ribbonY + 64} Q${cx},${L.ribbonY + 44} ${cx - ribbonHalf + 14},${L.ribbonY + 64} Z`}
        fill="#3f7fc7"
        opacity="0.55"
        transform="translate(0 6)"
      />
      <path
        d={`M${cx - ribbonHalf},${L.ribbonY + 8} Q${cx},${L.ribbonY - 16} ${cx + ribbonHalf},${L.ribbonY + 8} L${cx + ribbonHalf - 24},${L.ribbonY + 60} Q${cx},${L.ribbonY + 40} ${cx - ribbonHalf + 24},${L.ribbonY + 60} Z`}
        fill={`url(#${id}-navyband)`}
      />
      <text x={cx} y={L.ribbonY + 44} textAnchor="middle" fontFamily={F_SANS} fontWeight={800} fontSize="36" letterSpacing="4" fill="#ffffff">
        VIRTUAL RUN 2026
      </text>

      {/* anchor divider */}
      <g stroke={NAVY} strokeWidth="2.5" strokeLinecap="round">
        <line x1={cx - 190} y1={L.dividerY} x2={cx - 36} y2={L.dividerY} />
        <line x1={cx + 36} y1={L.dividerY} x2={cx + 190} y2={L.dividerY} />
      </g>
      <circle cx={cx - 190} cy={L.dividerY} r="4" fill={NAVY} />
      <circle cx={cx + 190} cy={L.dividerY} r="4" fill={NAVY} />
      <AnchorIcon x={cx - 15} y={L.dividerY - 19} s={0.5} color={NAVY} width={7} />

      {/* gold ribbon */}
      <g>
        <path d={`M${cx - goldHalf - 70},${L.goldY + 18} L${cx - goldHalf + 12},${L.goldY + 18} L${cx - goldHalf + 12},${L.goldY + goldH + 16} L${cx - goldHalf - 70},${L.goldY + goldH + 16} L${cx - goldHalf - 46},${L.goldY + goldH / 2 + 17} Z`} fill="#b8860b" />
        <path d={`M${cx + goldHalf + 70},${L.goldY + 18} L${cx + goldHalf - 12},${L.goldY + 18} L${cx + goldHalf - 12},${L.goldY + goldH + 16} L${cx + goldHalf + 70},${L.goldY + goldH + 16} L${cx + goldHalf + 46},${L.goldY + goldH / 2 + 17} Z`} fill="#b8860b" />
        <path d={`M${cx - goldHalf},${L.goldY + goldH} L${cx - goldHalf + 12},${L.goldY + goldH + 16} L${cx - goldHalf + 12},${L.goldY + goldH} Z`} fill="#6e4806" />
        <path d={`M${cx + goldHalf},${L.goldY + goldH} L${cx + goldHalf - 12},${L.goldY + goldH + 16} L${cx + goldHalf - 12},${L.goldY + goldH} Z`} fill="#6e4806" />
        <path
          d={`M${cx - goldHalf},${L.goldY + 4} Q${cx},${L.goldY - 10} ${cx + goldHalf},${L.goldY + 4} L${cx + goldHalf},${L.goldY + goldH} Q${cx},${L.goldY + goldH - 14} ${cx - goldHalf},${L.goldY + goldH} Z`}
          fill={`url(#${id}-goldband)`}
          stroke="#8a5a0b"
          strokeWidth="2"
        />
        <text x={cx} y={L.goldY + 46} textAnchor="middle" fontFamily={F_SANS} fontWeight={900} fontSize="38" letterSpacing="4" fill={NAVY_DEEP}>
          FINISHER CERTIFICATE
        </text>
      </g>

      {/* ── body ── */}
      <text x={cx} y={L.certifyY} textAnchor="middle" fontFamily={F_SANS} fontWeight={600} fontSize="29" fill={INK}>
        This is to certify that
      </text>
      <NameText L={L} p={p} />
      <line x1={cx - L.lineHalf} y1={L.lineY} x2={cx + L.lineHalf} y2={L.lineY} stroke={NAVY} strokeWidth="2" />
      <line x1={cx - L.lineHalf * 0.45} y1={L.lineY + 6} x2={cx + L.lineHalf * 0.45} y2={L.lineY + 6} stroke={GOLD} strokeWidth="2" />
      <text x={cx} y={L.completedY} textAnchor="middle" fontFamily={F_SANS} fontWeight={600} fontSize="29" fill={INK}>
        has successfully completed the
      </text>
      <text x={cx} y={L.eventY} textAnchor="middle" fontFamily={F_SANS} fontWeight={800} fontSize="42" fill={NAVY_DEEP}>
        Indian Navy Day Virtual Run 2026
      </text>

      {/* stats */}
      <StatBox
        id={id}
        box={L.boxes[0]}
        y={L.boxesY}
        label="DISTANCE"
        value={p.distance}
        icon={<ActivityFigure activity={p.activity} x={ix(L.boxes[0])} y={iy - 2} s={0.54} color={NAVY} />}
      />
      {p.time ? (
        <StatBox id={id} box={L.boxes[1]} y={L.boxesY} label="TIME" value={p.time} icon={<StopwatchIcon x={ix(L.boxes[1])} y={iy} s={0.54} color={NAVY} />} />
      ) : (
        <StatBox id={id} box={L.boxes[1]} y={L.boxesY} label="BIB NUMBER" value={truncate(p.bib || "—", 12)} icon={<BibIcon x={ix(L.boxes[1])} y={iy} s={0.54} color={NAVY} />} />
      )}
      <StatBox id={id} box={L.boxes[2]} y={L.boxesY} label="EVENT PERIOD" value={EVENT_PERIOD} icon={<CalendarIcon x={ix(L.boxes[2])} y={iy} s={0.54} color={NAVY} />} />

      {/* QR */}
      <g>
        <rect x={L.qr.x - 8} y={L.qr.y - 8} width={L.qr.size + 16} height={L.qr.size + 16} rx="8" fill="#ffffff" stroke={GOLD} strokeWidth="2.5" />
        {qr && (
          <path d={qr.d} transform={`translate(${L.qr.x} ${L.qr.y}) scale(${L.qr.size / qr.n})`} fill={NAVY_DEEP} shapeRendering="crispEdges" />
        )}
        <text x={L.qr.x + L.qr.size / 2} y={L.qr.y + L.qr.size + 34} textAnchor="middle" fontFamily={F_SANS} fontWeight={800} fontSize="16" letterSpacing="0.6" fill={NAVY_DEEP}>
          Verify Certificate
        </text>
      </g>

      <Laurel id={id} cx={L.emblem.cx} cy={L.emblem.cy} activity={p.activity} />

      {/* signature */}
      <g>
        <text x={L.sig.cx} y={L.sig.y} textAnchor="middle" fontFamily={F_SIGN} fontSize="62" fill={NAVY_DEEP} transform={`rotate(-4 ${L.sig.cx} ${L.sig.y})`}>
          Mountain Run
        </text>
        <line x1={L.sig.cx - 115} y1={L.sig.y + 18} x2={L.sig.cx + 115} y2={L.sig.y + 18} stroke={NAVY} strokeWidth="2" />
        <text x={L.sig.cx} y={L.sig.y + 48} textAnchor="middle" fontFamily={F_SANS} fontWeight={800} fontSize="21" fill={NAVY_DEEP}>
          Event Director
        </text>
        <text x={L.sig.cx} y={L.sig.y + 74} textAnchor="middle" fontFamily={F_SANS} fontWeight={700} fontSize="19" fill={INK}>
          MountainRun.in
        </text>
      </g>

      {/* ── bottom wave + footer ── */}
      <path d={L.wave} fill={`url(#${id}-wave)`} />
      <path d={L.waveLine} transform="translate(0 -10)" fill="none" stroke="#2f6fbf" strokeWidth="10" opacity="0.6" />
      <path d={L.waveLine} fill="none" stroke={`url(#${id}-goldband)`} strokeWidth="6" />
      <text x={L.footerPad} y={L.footerY} fontFamily={F_SANS} fontWeight={700} fontSize="16" letterSpacing="1" fill="#dbe7f5">
        {footerLeft}
      </text>
      <text x={L.W - L.footerPad} y={L.footerY} textAnchor="end" fontFamily={F_SANS} fontWeight={800} fontSize="16" letterSpacing="1" fill="#f3d27a">
        VERIFIED • MOUNTAINRUN.IN
      </text>

      {/* ── frame ── */}
      <rect x="12" y="12" width={L.W - 24} height={L.H - 24} fill="none" stroke={`url(#${id}-gold)`} strokeWidth="12" />
      <rect x="28" y="28" width={L.W - 56} height={L.H - 56} fill="none" stroke={GOLD} strokeWidth="2" />
      <CornerOrnament id={id} transform="translate(36 36)" />
      <CornerOrnament id={id} transform={`translate(${L.W - 36} 36) scale(-1 1)`} />
      <CornerOrnament id={id} transform={`translate(36 ${L.H - 36}) scale(1 -1)`} />
      <CornerOrnament id={id} transform={`translate(${L.W - 36} ${L.H - 36}) scale(-1 -1)`} />
    </svg>
  );
}

/* ───────────────────────── export (PNG) ───────────────────────── */

async function toDataUrl(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`font ${url} ${res.status}`);
  const blob = await res.blob();
  return new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result as string);
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(blob);
  });
}

let embeddedFontCss: Promise<string> | null = null;
function getEmbeddedFontCss() {
  if (!embeddedFontCss) {
    embeddedFontCss = (async () => {
      const entries = await Promise.all(
        (Object.keys(FONT_FILES) as (keyof typeof FONT_FILES)[]).map(async (k) => [k, await toDataUrl(FONT_FILES[k])] as const),
      );
      return fontFaceCss(Object.fromEntries(entries) as Record<keyof typeof FONT_FILES, string>);
    })().catch((e) => {
      embeddedFontCss = null; // allow retry
      throw e;
    });
  }
  return embeddedFontCss;
}

async function renderSvgToPngBlob(svg: SVGSVGElement, W: number, H: number, scale = 2): Promise<Blob> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("width", String(W));
  clone.setAttribute("height", String(H));
  clone.removeAttribute("style");
  const styleEl = clone.querySelector("style[data-cert-fonts]");
  try {
    const css = await getEmbeddedFontCss();
    if (styleEl) styleEl.textContent = css;
  } catch {
    /* fonts unavailable → system fallbacks still render a valid certificate */
  }
  const xml = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("SVG image failed to load"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    // Safari sometimes paints embedded fonts only on the 2nd draw.
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    await new Promise((r) => setTimeout(r, 150));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG encode failed"))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ───────────────────────── main component ───────────────────────── */

export function NavyDayCertificateCanvas({
  data,
  viewMode = "landscape",
  certRef,
  onShare,
  copied,
}: {
  data: NavyCertificateData;
  viewMode?: "landscape" | "portrait";
  certRef: React.RefObject<HTMLElement | null>;
  onShare?: () => void;
  copied?: boolean;
}) {
  const rawId = useId();
  const id = `nd${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const svgRef = useRef<SVGSVGElement>(null);
  const [busy, setBusy] = useState<null | "download" | "share">(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const L = viewMode === "portrait" ? PORTRAIT : LANDSCAPE;

  const prepared: Prepared = useMemo(() => {
    const certNo = cleanText(data.certificateNumber);
    const { name, latin } = formatName(data.runnerName);
    return {
      name,
      nameLatin: latin,
      distance: formatDistance(data.distance),
      time: formatFinishTime(data.finishTimeSeconds),
      bib: cleanText(data.bibNumber),
      certNo,
      issued: formatIssued(data.issuedAt),
      activity: getActivity(data.activityType, data.distance),
      verifyUrl: `${SITE_ORIGIN}/certificates/${encodeURIComponent(certNo || cleanText(data.bibNumber))}`,
    };
  }, [data]);

  const fontCss = useMemo(() => fontFaceCss(FONT_FILES), []);
  const fileBase = `MountainRun-NavyDay-2026-${(prepared.bib || prepared.certNo || "Finisher").replace(/[^A-Za-z0-9_-]/g, "")}${viewMode === "portrait" ? "-mobile" : ""}`;

  const makePng = useCallback(async () => {
    if (!svgRef.current) throw new Error("Certificate not ready");
    if (document.fonts?.ready) await document.fonts.ready;
    return renderSvgToPngBlob(svgRef.current, L.W, L.H, 2);
  }, [L.W, L.H]);

  const handleDownload = async () => {
    setErrorMsg(null);
    setBusy("download");
    try {
      saveBlob(await makePng(), `${fileBase}.png`);
    } catch (e) {
      console.error("Navy certificate export failed", e);
      setErrorMsg("Download nahi ho paya. Print → Save as PDF try karein.");
    } finally {
      setBusy(null);
    }
  };

  const shareText = `⚓ Proud to share my Finisher Certificate for the Indian Navy Day Virtual Run 2026 (${prepared.distance}) with MountainRun.in!\n\nVerify: ${prepared.verifyUrl}`;

  const handleShare = async () => {
    setErrorMsg(null);
    // Mobile: share the actual PNG to WhatsApp/Instagram via the native sheet.
    try {
      if (typeof navigator !== "undefined" && navigator.share && navigator.canShare) {
        setBusy("share");
        const blob = await makePng();
        const file = new File([blob], `${fileBase}.png`, { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], text: shareText, title: "Indian Navy Day Virtual Run 2026" });
          return;
        }
      }
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return; // user closed the sheet
    } finally {
      setBusy(null);
    }
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, "_blank", "noopener,noreferrer");
  };

  const isPortrait = viewMode === "portrait";

  return (
    <div className={`relative mx-auto w-full space-y-4 sm:space-y-5 ${isPortrait ? "max-w-xl" : "max-w-5xl"}`}>
      {/* Print: only the certificate, edge to edge, correct orientation */}
      <style>{`
        @media print {
          @page { size: A4 ${isPortrait ? "portrait" : "landscape"}; margin: 0; }
          html, body { background: #fff !important; }
          body * { visibility: hidden !important; }
          #certificate-print, #certificate-print * { visibility: visible !important; }
          #certificate-print { position: fixed !important; inset: 0 !important; margin: 0 !important;
            width: 100vw !important; height: 100vh !important; max-width: none !important;
            box-shadow: none !important; border-radius: 0 !important; display: flex !important;
            align-items: center; justify-content: center; }
          #certificate-print svg { width: 100% !important; height: 100% !important; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>

      {/* Action bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#d4a024]/40 bg-[#071d3d]/95 px-4 py-3 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="text-lg" aria-hidden>
            ⚓
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-black uppercase tracking-wider text-[#f0c450]">Indian Navy Day Virtual Run 2026</p>
            <p className="text-[11px] text-sky-200/80">
              {isPortrait ? "Mobile format • 2262×3200 PNG" : "A4 landscape • 3200×2262 PNG"}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={handleDownload}
            disabled={busy !== null}
            className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d4a024] to-[#f0c450] px-4 py-2.5 text-xs font-black uppercase tracking-wide text-[#071d3d] shadow-md transition hover:brightness-105 active:scale-95 disabled:opacity-60 sm:col-span-1"
          >
            {busy === "download" ? "Preparing…" : "⬇ Download PNG"}
          </button>
          <button
            type="button"
            onClick={handleShare}
            disabled={busy !== null}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#138808] px-3 py-2.5 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-60"
          >
            {busy === "share" ? "Opening…" : "Share"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-300/30 bg-white/10 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
          >
            Print / PDF
          </button>
          {onShare && (
            <button
              type="button"
              onClick={onShare}
              className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-white/20 sm:col-span-1"
            >
              {copied ? "✓ Link copied" : "Copy link"}
            </button>
          )}
        </div>
      </div>
      {errorMsg && (
        <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-200 print:hidden">
          {errorMsg}
        </p>
      )}

      {/* Certificate — scales fluidly, identical on every screen */}
      <article
        ref={certRef as React.RefObject<HTMLElement>}
        id="certificate-print"
        className="relative mx-auto w-full overflow-hidden rounded-md shadow-[0_24px_60px_rgba(7,29,61,0.35)] sm:rounded-lg"
        style={{ aspectRatio: `${L.W} / ${L.H}`, background: "#eaf4fc" }}
      >
        <CertificateSvg L={L} p={prepared} id={id} svgRef={svgRef} fontCss={fontCss} />
      </article>
    </div>
  );
}

export default NavyDayCertificateCanvas;
