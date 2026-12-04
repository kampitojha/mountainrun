"use client";

import React, { useState } from "react";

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

function formatFinishTime(seconds: number | null | undefined) {
  if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) return "—";
  const total = Math.round(seconds);
  const d = Math.floor(total / 86400);
  const remDay = total % 86400;
  const h = Math.floor(remDay / 3600);
  const m = Math.floor((remDay % 3600) / 60);
  const s = remDay % 60;
  if (d > 0) {
    return `${d}d ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  if (h > 0) {
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatDistanceLabel(raw: string | undefined) {
  const clean = (raw || "5 KM").toUpperCase().trim().replace(/[[\]]/g, "");
  if (clean.endsWith("KM") || clean.endsWith("MILES") || clean.endsWith("MI")) return clean;
  return `${clean} KM`;
}

function getActivityLabel(activityType?: string | null, distance?: string) {
  const raw = (activityType || "").toLowerCase();
  const dist = (distance || "").toLowerCase();
  if (raw.includes("cycl") || raw.includes("ride") || dist.includes("cycl")) return "CYCLING";
  if (raw.includes("walk") || dist.includes("walk")) return "WALKING";
  return "RUNNING";
}

/* ─────────────────────────── CANVAS 2D HIGH-RES DOWNLOAD RENDERER (2048 x 1366) ─────────────────────────── */

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawAshokaChakra(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, alpha = 0.25) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = "#0a2a5e";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.18, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 24; i++) {
    const angle = (i * Math.PI * 2) / 24;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * radius * 0.18, cy + Math.sin(angle) * radius * 0.18);
    ctx.lineTo(cx + Math.cos(angle) * radius * 0.96, cy + Math.sin(angle) * radius * 0.96);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAnchor(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Ring
  ctx.beginPath();
  ctx.arc(0, -22, 6, 0, Math.PI * 2);
  ctx.stroke();
  // Vertical shank
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(0, 20);
  ctx.stroke();
  // Crossbar
  ctx.beginPath();
  ctx.moveTo(-12, -9);
  ctx.lineTo(12, -9);
  ctx.stroke();
  // Fluke curve
  ctx.beginPath();
  ctx.arc(0, 4, 18, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Arrow tips
  ctx.beginPath();
  ctx.moveTo(-18, 10);
  ctx.lineTo(-22, 18);
  ctx.lineTo(-12, 16);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(18, 10);
  ctx.lineTo(22, 18);
  ctx.lineTo(12, 16);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawNavalCrestCanvas(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer soft glow
  const glow = ctx.createRadialGradient(0, 0, 20, 0, 0, 125);
  glow.addColorStop(0, "rgba(212, 160, 36, 0.28)");
  glow.addColorStop(1, "rgba(212, 160, 36, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 125, 0, Math.PI * 2);
  ctx.fill();

  // Laurel wreath leaves
  ctx.fillStyle = "#c8961e";
  for (let side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const angle = -0.3 + i * 0.25;
      const r = 74;
      const lx = side * Math.cos(angle) * r;
      const ly = 14 - Math.sin(angle) * r * 0.85;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(side * (angle + 0.5));
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Navy shield inside
  ctx.fillStyle = "#071d3d";
  ctx.strokeStyle = "#e7be4c";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gold Anchor inside shield
  drawAnchor(ctx, 0, 4, 1.35, "#f0c450");

  // Crown / Emblem top bar
  ctx.fillStyle = "#d4a024";
  drawRoundedRect(ctx, -22, -78, 44, 18, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -82, 10, 0, Math.PI * 2);
  ctx.fill();

  // Bottom ribbon
  ctx.fillStyle = "#071d3d";
  ctx.strokeStyle = "#e7be4c";
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, -84, 58, 168, 32, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f5d77f";
  ctx.font = "900 17px 'Montserrat', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("INDIAN NAVY DAY", 0, 74);

  ctx.restore();
}

function drawWarshipCanvas(ctx: CanvasRenderingContext2D) {
  ctx.save();
  // Positioned cleanly in bottom-left margin (x: 32..428, y: 830..1030), well clear of QR at x=480
  ctx.translate(32, 920);
  ctx.scale(0.92, 0.92);
  const grad = ctx.createLinearGradient(0, -90, 0, 120);
  grad.addColorStop(0, "#1d4f8a");
  grad.addColorStop(1, "#08224a");
  ctx.fillStyle = grad;

  // Hull
  ctx.beginPath();
  ctx.moveTo(0, 70);
  ctx.lineTo(395, 70);
  ctx.lineTo(370, 118);
  ctx.lineTo(25, 118);
  ctx.closePath();
  ctx.fill();

  // Superstructure
  ctx.beginPath();
  ctx.moveTo(85, 70);
  ctx.lineTo(105, 15);
  ctx.lineTo(185, 15);
  ctx.lineTo(195, -25);
  ctx.lineTo(235, -25);
  ctx.lineTo(250, 22);
  ctx.lineTo(300, 22);
  ctx.lineTo(320, 70);
  ctx.closePath();
  ctx.fill();

  // Mast & Radar
  ctx.strokeStyle = "#0f3769";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(215, -25);
  ctx.lineTo(215, -92);
  ctx.moveTo(195, -62);
  ctx.lineTo(235, -62);
  ctx.moveTo(202, -44);
  ctx.lineTo(228, -44);
  ctx.stroke();

  // Bow deck gun
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(340, 62);
  ctx.lineTo(378, 46);
  ctx.stroke();

  // White bow wake foam
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(355, 115);
  ctx.quadraticCurveTo(405, 102, 430, 120);
  ctx.stroke();

  ctx.restore();
}

function drawHelicopterCanvas(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#163b6b";

  // Body
  ctx.beginPath();
  ctx.ellipse(0, 0, 56, 20, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Tail boom
  ctx.beginPath();
  ctx.moveTo(45, -4);
  ctx.lineTo(118, -14);
  ctx.lineTo(126, -32);
  ctx.lineTo(114, -32);
  ctx.lineTo(106, -8);
  ctx.lineTo(42, 6);
  ctx.closePath();
  ctx.fill();

  // Cockpit glass
  ctx.fillStyle = "#7dd3fc";
  ctx.beginPath();
  ctx.ellipse(-28, -2, 18, 9, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Main rotor
  ctx.strokeStyle = "#0a2549";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, -28);
  ctx.moveTo(-88, -28);
  ctx.lineTo(88, -26);
  ctx.stroke();

  // Landing skids
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-25, 18);
  ctx.lineTo(-20, 28);
  ctx.moveTo(22, 18);
  ctx.lineTo(27, 28);
  ctx.moveTo(-38, 28);
  ctx.lineTo(40, 28);
  ctx.stroke();

  ctx.restore();
}

function drawSalutingSailorsCanvas(ctx: CanvasRenderingContext2D) {
  ctx.save();
  // Cleanly placed in right margin (x: 1620..1970, y: 830..1080)
  ctx.translate(1640, 880);
  const sailors = [
    { x: 40, scale: 0.92, alpha: 0.45 },
    { x: 135, scale: 1.0, alpha: 0.62 },
    { x: 235, scale: 1.08, alpha: 0.8 },
  ];

  // Deck railing
  ctx.strokeStyle = "rgba(10, 42, 94, 0.45)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 125);
  ctx.lineTo(310, 125);
  ctx.moveTo(0, 152);
  ctx.lineTo(310, 152);
  ctx.stroke();

  for (const s of sailors) {
    ctx.save();
    ctx.translate(s.x, 0);
    ctx.scale(s.scale, s.scale);
    ctx.fillStyle = `rgba(11, 44, 92, ${s.alpha})`;

    // Cap
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-14, 2, 28, 6);

    // Head
    ctx.beginPath();
    ctx.arc(0, 20, 13, 0, Math.PI * 2);
    ctx.fill();

    // Torso
    ctx.beginPath();
    ctx.moveTo(-22, 38);
    ctx.lineTo(22, 38);
    ctx.lineTo(17, 135);
    ctx.lineTo(-17, 135);
    ctx.closePath();
    ctx.fill();

    // Saluting arm
    ctx.strokeStyle = `rgba(11, 44, 92, ${s.alpha})`;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(18, 44);
    ctx.lineTo(34, 30);
    ctx.lineTo(14, 14);
    ctx.stroke();

    ctx.restore();
  }
  ctx.restore();
}

export async function generateNavyDayCertificatePng(data: NavyCertificateData): Promise<string | null> {
  try {
    const W = 2048;
    const H = 1366;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    if (typeof document !== "undefined" && document.fonts) {
      try {
        await Promise.all([
          document.fonts.load("900 72px 'Cinzel'"),
          document.fonts.load("92px 'Great Vibes'"),
          document.fonts.load("bold 28px 'Montserrat'"),
          document.fonts.load("600 24px 'Plus Jakarta Sans'"),
        ]);
        await document.fonts.ready;
      } catch {
        // fallback fonts
      }
    }

    // 1. Sky-to-ocean atmospheric backdrop
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#d5eafb");
    bg.addColorStop(0.35, "#f5fafe");
    bg.addColorStop(0.68, "#e6f2fc");
    bg.addColorStop(1, "#beddf6");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Soft radiant center halo for text legibility
    const halo = ctx.createRadialGradient(W / 2, 580, 80, W / 2, 580, 760);
    halo.addColorStop(0, "rgba(255, 255, 255, 0.92)");
    halo.addColorStop(0.6, "rgba(255, 255, 255, 0.55)");
    halo.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);

    // Subtle compass rose watermark behind center
    ctx.save();
    ctx.globalAlpha = 0.045;
    ctx.strokeStyle = "#071d3d";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W / 2, 590, 310, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2, 590, 260, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 2. Top-left Tricolor wave + Ashoka Chakra
    ctx.save();
    // Saffron
    ctx.fillStyle = "#FF9933";
    ctx.beginPath();
    ctx.moveTo(28, 28);
    ctx.lineTo(440, 28);
    ctx.quadraticCurveTo(280, 130, 28, 220);
    ctx.closePath();
    ctx.fill();
    // White
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(28, 120);
    ctx.quadraticCurveTo(230, 80, 440, 28);
    ctx.lineTo(495, 28);
    ctx.quadraticCurveTo(260, 175, 28, 290);
    ctx.closePath();
    ctx.fill();
    // Green
    ctx.fillStyle = "#138808";
    ctx.beginPath();
    ctx.moveTo(28, 220);
    ctx.quadraticCurveTo(230, 145, 495, 28);
    ctx.lineTo(540, 28);
    ctx.quadraticCurveTo(285, 215, 28, 350);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawAshokaChakra(ctx, 310, 235, 110, 0.16);

    // 3. Ocean wave layers at bottom (below y=1040)
    // Back ocean mist wave
    ctx.fillStyle = "rgba(22, 78, 135, 0.14)";
    ctx.beginPath();
    ctx.moveTo(0, 1060);
    ctx.bezierCurveTo(520, 990, 1180, 1140, W, 1020);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Side Naval Artwork (strictly in left & right margins so center is 100% clear)
    drawWarshipCanvas(ctx);
    drawHelicopterCanvas(ctx, 1765, 595);
    drawSalutingSailorsCanvas(ctx);

    // Sweeping Navy & Gold bottom wave
    ctx.fillStyle = "#0b356e";
    ctx.beginPath();
    ctx.moveTo(0, 1170);
    ctx.bezierCurveTo(480, 1245, 1320, 1225, W, 1085);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#071d3d";
    ctx.beginPath();
    ctx.moveTo(0, 1210);
    ctx.bezierCurveTo(560, 1265, 1420, 1245, W, 1130);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Gold wave highlight
    const waveGold = ctx.createLinearGradient(0, 1150, W, 1250);
    waveGold.addColorStop(0, "#b8860b");
    waveGold.addColorStop(0.5, "#f5d77f");
    waveGold.addColorStop(1, "#b8860b");
    ctx.strokeStyle = waveGold;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 1168);
    ctx.bezierCurveTo(480, 1243, 1320, 1223, W, 1083);
    ctx.stroke();

    // 4. Ornate Double Gold Border & Corner Brackets
    ctx.strokeStyle = "#c8961e";
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = "#e7be4c";
    ctx.lineWidth = 3;
    ctx.strokeRect(38, 38, W - 76, H - 76);

    // Corner filigree squares
    const corners = [
      [24, 24],
      [W - 74, 24],
      [24, H - 74],
      [W - 74, H - 74],
    ];
    ctx.fillStyle = "#d4a024";
    for (const [cx, cy] of corners) {
      ctx.fillRect(cx, cy, 50, 8);
      ctx.fillRect(cx, cy, 8, 50);
    }

    // 5. Top-Right Naval Crest
    drawNavalCrestCanvas(ctx, 1785, 185);

    // 6. Center Header: MountainRun.in + Tricolor bars
    const centerX = W / 2;
    // Mountain peaks
    ctx.fillStyle = "#071d3d";
    ctx.beginPath();
    ctx.moveTo(centerX - 64, 130);
    ctx.lineTo(centerX - 18, 72);
    ctx.lineTo(centerX + 8, 105);
    ctx.lineTo(centerX + 34, 78);
    ctx.lineTo(centerX + 68, 130);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(centerX - 18, 72);
    ctx.lineTo(centerX - 30, 92);
    ctx.lineTo(centerX - 16, 86);
    ctx.lineTo(centerX - 6, 94);
    ctx.closePath();
    ctx.fill();

    // Tricolor small flags flanking MountainRun.in
    const drawMiniFlag = (fx: number, fy: number) => {
      ctx.fillStyle = "#FF9933";
      ctx.fillRect(fx, fy, 48, 7);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(fx, fy + 7, 48, 7);
      ctx.fillStyle = "#138808";
      ctx.fillRect(fx, fy + 14, 48, 7);
    };
    drawMiniFlag(centerX - 245, 146);
    drawMiniFlag(centerX + 197, 146);

    ctx.fillStyle = "#071d3d";
    ctx.font = "900 34px 'Montserrat', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("MountainRun.in", centerX, 157);

    // 7. Main Title: INDIAN NAVY DAY
    ctx.fillStyle = "#071d3d";
    ctx.font = "900 76px 'Cinzel', 'Montserrat', serif";
    ctx.fillText("INDIAN NAVY DAY", centerX, 245);

    // Navy Ribbon: VIRTUAL RUN 2026
    ctx.fillStyle = "#071d3d";
    ctx.beginPath();
    ctx.moveTo(centerX - 270, 302);
    ctx.lineTo(centerX + 270, 302);
    ctx.lineTo(centerX + 250, 348);
    ctx.lineTo(centerX - 250, 348);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#d4a024";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 28px 'Montserrat', sans-serif";
    ctx.fillText("VIRTUAL RUN 2026", centerX, 326);

    // Small Anchor below ribbon
    drawAnchor(ctx, centerX, 386, 0.9, "#071d3d");

    // 8. Gold Ribbon: FINISHER CERTIFICATE
    const ribbonGrad = ctx.createLinearGradient(centerX - 310, 425, centerX + 310, 425);
    ribbonGrad.addColorStop(0, "#b8860b");
    ribbonGrad.addColorStop(0.25, "#f3cf65");
    ribbonGrad.addColorStop(0.5, "#ffe58f");
    ribbonGrad.addColorStop(0.75, "#f3cf65");
    ribbonGrad.addColorStop(1, "#b8860b");
    ctx.fillStyle = ribbonGrad;
    drawRoundedRect(ctx, centerX - 310, 424, 620, 66, 8);
    ctx.fill();
    ctx.strokeStyle = "#8a6204";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#071d3d";
    ctx.font = "900 32px 'Montserrat', sans-serif";
    ctx.fillText("FINISHER CERTIFICATE", centerX, 458);

    // 9. "This is to certify that"
    ctx.fillStyle = "#2b3e58";
    ctx.font = "600 26px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("This is to certify that", centerX, 535);

    // 10. Participant Name (auto-scaled so it NEVER overlaps side art!)
    let nameFontSize = 98;
    const maxNameWidth = 920;
    ctx.font = `${nameFontSize}px 'Great Vibes', 'Dancing Script', cursive`;
    let nameWidth = ctx.measureText(data.runnerName).width;
    if (nameWidth > maxNameWidth) {
      nameFontSize = Math.max(46, Math.floor(nameFontSize * (maxNameWidth / nameWidth)));
      ctx.font = `${nameFontSize}px 'Great Vibes', 'Dancing Script', cursive`;
    }
    ctx.fillStyle = "rgba(7, 29, 61, 0.14)";
    ctx.fillText(data.runnerName, centerX + 2, 622);
    ctx.fillStyle = "#071d3d";
    ctx.fillText(data.runnerName, centerX, 620);

    // Subtle gold underline under name
    ctx.strokeStyle = "rgba(200, 150, 30, 0.55)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(centerX - 320, 672);
    ctx.lineTo(centerX + 320, 672);
    ctx.stroke();

    // 11. Completion line
    ctx.fillStyle = "#1e293b";
    ctx.font = "600 26px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("has successfully completed the", centerX, 718);
    ctx.fillStyle = "#071d3d";
    ctx.font = "900 32px 'Montserrat', sans-serif";
    ctx.fillText("Indian Navy Day Virtual Run 2026", centerX, 762);

    // 12. 3 Crisp Stat Cards (strictly centered in x: 524..1524, y: 815..935)
    const cards = [
      { label: "DISTANCE", value: formatDistanceLabel(data.distance), sub: getActivityLabel(data.activityType, data.distance) },
      { label: "FINISH TIME", value: formatFinishTime(data.finishTimeSeconds), sub: "VERIFIED TIMING" },
      { label: "EVENT PERIOD", value: "4 – 10 DEC 2026", sub: `BIB: ${data.bibNumber}` },
    ];
    const cardW = 308;
    const cardGap = 28;
    const startX = centerX - (cardW * 3 + cardGap * 2) / 2;
    const cardY = 815;
    const cardH = 122;

    cards.forEach((c, idx) => {
      const x = startX + idx * (cardW + cardGap);
      ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
      ctx.strokeStyle = "#b8cce0";
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, x, cardY, cardW, cardH, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#64748b";
      ctx.font = "800 17px 'Montserrat', sans-serif";
      ctx.fillText(c.label, x + cardW / 2, cardY + 28);

      ctx.fillStyle = "#071d3d";
      ctx.font = "900 31px 'Montserrat', sans-serif";
      ctx.fillText(c.value, x + cardW / 2, cardY + 66);

      ctx.fillStyle = "#c8961e";
      ctx.font = "800 14px 'Montserrat', sans-serif";
      ctx.fillText(c.sub, x + cardW / 2, cardY + 100);
    });

    // 13. Bottom Center: Golden Laurel Seal
    ctx.save();
    ctx.translate(centerX, 1080);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#d4a024";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#071d3d";
    ctx.font = "900 13px 'Montserrat', sans-serif";
    ctx.fillText("OFFICIAL", 0, -24);
    drawAnchor(ctx, 0, 3, 0.72, "#c8961e");
    ctx.fillStyle = "#071d3d";
    ctx.font = "900 12px 'Montserrat', sans-serif";
    ctx.fillText("FINISHER", 0, 33);
    ctx.restore();

    // 14. Bottom Left: QR Code + Certificate ID (in white card above dark wave)
    const cleanCertNumber = data.certificateNumber.replace(/[[\]]/g, "").trim();
    const verifyUrl =
      typeof window !== "undefined"
        ? window.location.href
        : `https://mountainrun.in/certificates/${cleanCertNumber}`;

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#c8961e";
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 480, 1000, 132, 132, 12);
    ctx.fill();
    ctx.stroke();

    const qrImg = new Image();
    qrImg.crossOrigin = "anonymous";
    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=0&color=071d3d&bgcolor=ffffff&data=${encodeURIComponent(verifyUrl)}`;
    await new Promise<void>((resolve) => {
      qrImg.onload = () => resolve();
      qrImg.onerror = () => resolve();
    });
    if (qrImg.complete && qrImg.naturalWidth > 0) {
      ctx.drawImage(qrImg, 492, 1012, 108, 108);
    }

    ctx.fillStyle = "#071d3d";
    ctx.font = "800 16px 'Montserrat', sans-serif";
    ctx.fillText("VERIFY CERTIFICATE", 546, 1154);

    // 15. Bottom Right: Event Director Signature
    ctx.save();
    ctx.fillStyle = "#071d3d";
    ctx.font = "700 44px 'Dancing Script', 'Great Vibes', cursive";
    ctx.fillText("Mountain Run", 1470, 1055);
    ctx.strokeStyle = "#c8961e";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(1355, 1085);
    ctx.lineTo(1585, 1085);
    ctx.stroke();
    ctx.fillStyle = "#071d3d";
    ctx.font = "800 18px 'Montserrat', sans-serif";
    ctx.fillText("Event Director", 1470, 1110);
    ctx.fillStyle = "#475569";
    ctx.font = "700 15px 'Montserrat', sans-serif";
    ctx.fillText("MountainRun.in", 1470, 1134);
    ctx.restore();

    // 16. Certificate ID & BIB cleanly inside bottom dark wave
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 20px 'Montserrat', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`Certificate ID: ${cleanCertNumber}   •   BIB: ${data.bibNumber}`, 64, 1302);
    ctx.textAlign = "right";
    ctx.fillStyle = "#f5d77f";
    ctx.fillText("VERIFIED BY MOUNTAINRUN.IN", W - 64, 1302);

    return canvas.toDataURL("image/png", 0.98);
  } catch (err) {
    console.warn("Navy Day certificate canvas error:", err);
    return null;
  }
}

/* ─────────────────────────── INLINE SVG ARTWORK COMPONENTS ─────────────────────────── */

function NavalCrestSvg() {
  return (
    <svg className="w-14 h-14 sm:w-24 sm:h-24 drop-shadow-md select-none" viewBox="0 0 140 140" fill="none">
      <circle cx="70" cy="64" r="52" fill="#071d3d" fillOpacity="0.08" />
      {/* Golden Laurel Wreath */}
      <g fill="#c8961e">
        <ellipse cx="26" cy="70" rx="9" ry="4" transform="rotate(-35 26 70)" />
        <ellipse cx="24" cy="56" rx="9" ry="4" transform="rotate(-15 24 56)" />
        <ellipse cx="29" cy="42" rx="9" ry="4" transform="rotate(10 29 42)" />
        <ellipse cx="38" cy="30" rx="9" ry="4" transform="rotate(30 38 30)" />
        <ellipse cx="114" cy="70" rx="9" ry="4" transform="rotate(35 114 70)" />
        <ellipse cx="116" cy="56" rx="9" ry="4" transform="rotate(15 116 56)" />
        <ellipse cx="111" cy="42" rx="9" ry="4" transform="rotate(-10 111 42)" />
        <ellipse cx="102" cy="30" rx="9" ry="4" transform="rotate(-30 102 30)" />
      </g>
      {/* Crest Crown */}
      <rect x="54" y="14" width="32" height="10" rx="4" fill="#d4a024" />
      <circle cx="70" cy="11" r="5" fill="#f0c450" />
      {/* Navy Shield */}
      <circle cx="70" cy="62" r="34" fill="#071d3d" stroke="#e7be4c" strokeWidth="3" />
      {/* Anchor */}
      <circle cx="70" cy="45" r="4" stroke="#f0c450" strokeWidth="2.5" />
      <path d="M70 49 V78 M60 55 H80 M54 68 C54 78 62 82 70 82 C78 82 86 78 86 68" stroke="#f0c450" strokeWidth="3" strokeLinecap="round" />
      {/* Bottom Banner */}
      <rect x="18" y="96" width="104" height="22" rx="6" fill="#071d3d" stroke="#e7be4c" strokeWidth="2" />
      <text x="70" y="110" textAnchor="middle" fill="#f5d77f" fontSize="9.5" fontWeight="900" fontFamily="Montserrat, sans-serif">
        INDIAN NAVY DAY
      </text>
    </svg>
  );
}

function WarshipSvg({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 320 140" fill="none">
      <defs>
        <linearGradient id="shipGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e4e8c" />
          <stop offset="100%" stopColor="#071d3d" />
        </linearGradient>
      </defs>
      {/* Hull */}
      <path d="M12 96 H292 L272 128 H30 Z" fill="url(#shipGrad)" />
      {/* Superstructure */}
      <path d="M68 96 L82 54 H138 L146 28 H178 L188 60 H226 L242 96 Z" fill="url(#shipGrad)" />
      {/* Mast */}
      <path d="M162 28 V4 M148 15 H176 M152 22 H172" stroke="#0f3769" strokeWidth="4" strokeLinecap="round" />
      {/* Deck Gun */}
      <path d="M250 92 L282 80" stroke="#0f3769" strokeWidth="4" strokeLinecap="round" />
      {/* Foam Wake */}
      <path d="M262 126 Q296 116 314 130" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function HelicopterAndSailorsSvg({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 260 220" fill="none">
      {/* Naval Helicopter */}
      <g transform="translate(80, 32)">
        <ellipse cx="42" cy="24" rx="34" ry="12" fill="#163b6b" />
        <path d="M72 22 L124 14 L130 2 L120 2 L114 19 L70 28 Z" fill="#163b6b" />
        <ellipse cx="24" cy="22" rx="11" ry="6" fill="#7dd3fc" />
        <path d="M42 12 V5 M-8 5 H94" stroke="#0a2549" strokeWidth="3" strokeLinecap="round" />
        <path d="M22 36 L26 42 M58 36 L62 42 M15 42 H70" stroke="#0a2549" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      {/* Saluting Sailors Silhouette */}
      <g transform="translate(30, 105)" fill="#0b2c5c">
        {[
          { x: 25, op: 0.38 },
          { x: 95, op: 0.55 },
          { x: 168, op: 0.72 },
        ].map((s, idx) => (
          <g key={idx} transform={`translate(${s.x}, 0)`} opacity={s.op}>
            <ellipse cx="14" cy="6" rx="12" ry="4.5" />
            <circle cx="14" cy="18" r="8.5" />
            <path d="M0 30 H28 L24 95 H4 Z" />
            <path d="M25 34 L36 24 L23 13" stroke="#0b2c5c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ))}
        <path d="M0 86 H215 M0 102 H215" stroke="#0a2a5e" strokeOpacity="0.4" strokeWidth="2.5" />
      </g>
    </svg>
  );
}

/* ─────────────────────────── MAIN COMPONENT ─────────────────────────── */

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
  const [downloading, setDownloading] = useState(false);

  const cleanCertNumber = data.certificateNumber.replace(/[[\]]/g, "").trim();
  const verifyUrl =
    typeof window !== "undefined"
      ? window.location.href
      : `https://mountainrun.in/certificates/${cleanCertNumber}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=0&color=071d3d&bgcolor=ffffff&data=${encodeURIComponent(verifyUrl)}`;

  const handleNavyDownload = async () => {
    try {
      setDownloading(true);
      const dataUrl = await generateNavyDayCertificatePng(data);
      if (dataUrl) {
        const link = document.createElement("a");
        link.download = `MountainRun-IndianNavyDay-Certificate-${data.bibNumber || cleanCertNumber || "Finisher"}.png`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } finally {
      setDownloading(false);
    }
  };

  const handleWhatsAppShare = () => {
    if (typeof window !== "undefined") {
      const shareText = `⚓ Proud to share my official Finisher Certificate for the Indian Navy Day Virtual Run 2026 (${formatDistanceLabel(data.distance)}) with Mountain Run!\n\nVerify certificate: ${window.location.href}`;
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, "_blank");
    }
  };

  const isPortrait = viewMode === "portrait";

  return (
    <div className={`w-full mx-auto space-y-5 sm:space-y-6 transition-all duration-300 relative ${isPortrait ? "max-w-lg" : "max-w-4xl"}`}>
      {/* Ambient Naval Glow */}
      <div className="absolute -inset-4 sm:-inset-8 rounded-[2.5rem] bg-gradient-to-tr from-[#071d3d]/25 via-[#38bdf8]/15 to-[#d4a024]/20 blur-3xl opacity-80 pointer-events-none -z-10" />

      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d4a024]/40 bg-[#071d3d]/90 px-4 py-3 text-white shadow-lg print:hidden">
        <div className="flex items-center gap-2.5">
          <span className="text-lg">⚓</span>
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-[#f0c450]">
              Indian Navy Day Virtual Run 2026
            </p>
            <p className="text-[11px] text-sky-200/80">
              High-Res 2048×1366 Print-Ready PNG • Zero Overlap
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleNavyDownload}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4a024] to-[#f0c450] px-4 py-2 text-xs font-black uppercase tracking-wide text-[#071d3d] shadow-md hover:brightness-105 active:scale-95 transition disabled:opacity-60"
          >
            {downloading ? "Generating PNG..." : "⬇️ Download High-Res PNG"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/30 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20 transition"
          >
            🖨️ Print / PDF
          </button>
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#138808] px-3 py-2 text-xs font-bold text-white hover:brightness-110 transition"
          >
            📲 WhatsApp
          </button>
          {onShare && (
            <button
              type="button"
              onClick={onShare}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20 transition"
            >
              {copied ? "✅ Copied" : "🔗 Copy Link"}
            </button>
          )}
        </div>
      </div>

      {/* Certificate Canvas */}
      <article
        ref={certRef}
        id="certificate-print"
        className={`relative overflow-hidden rounded-2xl sm:rounded-3xl shadow-2xl mx-auto select-none ${
          isPortrait ? "w-full" : "w-[760px] sm:w-full"
        }`}
        style={{
          background: "linear-gradient(155deg, #d7ecfb 0%, #f5fafe 38%, #e4f1fb 70%, #badbf5 100%)",
          border: "3.5px solid #c8961e",
          boxShadow: "0 24px 60px rgba(7, 29, 61, 0.35)",
          color: "#071d3d",
        }}
      >
        {/* Inner Gold Frame */}
        <div className="pointer-events-none absolute inset-2 sm:inset-3 rounded-xl sm:rounded-2xl border border-[#e7be4c]/80 z-20" />

        {/* Corner Accents */}
        <div className="pointer-events-none absolute top-2 left-2 w-8 h-8 border-t-4 border-l-4 border-[#c8961e] rounded-tl-xl z-20" />
        <div className="pointer-events-none absolute top-2 right-2 w-8 h-8 border-t-4 border-r-4 border-[#c8961e] rounded-tr-xl z-20" />
        <div className="pointer-events-none absolute bottom-2 left-2 w-8 h-8 border-b-4 border-l-4 border-[#c8961e] rounded-bl-xl z-20" />
        <div className="pointer-events-none absolute bottom-2 right-2 w-8 h-8 border-b-4 border-r-4 border-[#c8961e] rounded-br-xl z-20" />

        {/* Top-Left Tricolor Ribbon Wave + Ashoka Chakra Watermark */}
        <svg className="pointer-events-none absolute top-0 left-0 w-40 h-32 sm:w-64 sm:h-48 z-0" viewBox="0 0 260 190" fill="none">
          <path d="M0 0 H210 Q130 60 0 110 Z" fill="#FF9933" />
          <path d="M0 55 Q110 35 210 0 H235 Q130 85 0 145 Z" fill="#FFFFFF" />
          <path d="M0 108 Q115 65 235 0 H255 Q140 105 0 175 Z" fill="#138808" />
          <circle cx="135" cy="95" r="44" stroke="#0a2a5e" strokeOpacity="0.16" strokeWidth="2.5" />
          <circle cx="135" cy="95" r="8" stroke="#0a2a5e" strokeOpacity="0.16" strokeWidth="1.5" />
        </svg>

        {/* Center Compass Rose Watermark */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.045] z-0">
          <svg className="w-72 h-72 sm:w-96 sm:h-96" viewBox="0 0 200 200" fill="none">
            <circle cx="100" cy="100" r="88" stroke="#071d3d" strokeWidth="2" />
            <circle cx="100" cy="100" r="72" stroke="#071d3d" strokeWidth="1.5" strokeDasharray="4 4" />
            <path d="M100 6 L112 88 L194 100 L112 112 L100 194 L88 112 L6 100 L88 88 Z" fill="#071d3d" />
          </svg>
        </div>

        {/* Left Side Naval Warship (subtle in portrait, crisp in landscape) */}
        <WarshipSvg
          className={`pointer-events-none absolute bottom-12 sm:bottom-14 left-1 z-0 transition-opacity ${
            isPortrait ? "w-28 opacity-15" : "w-36 sm:w-44 opacity-85"
          }`}
        />

        {/* Right Side Helicopter & Saluting Sailors */}
        <HelicopterAndSailorsSvg
          className={`pointer-events-none absolute bottom-12 sm:bottom-14 right-1 z-0 transition-opacity ${
            isPortrait ? "w-24 opacity-15" : "w-32 sm:w-44 opacity-90"
          }`}
        />

        {/* ── MAIN CONTENT FLOW (Relative z-10, Strict Flex/Grid, Zero Overlap) ── */}
        <div className={`relative z-10 flex flex-col items-center text-center ${isPortrait ? "px-5 pt-7 pb-16" : "px-8 sm:px-14 pt-7 sm:pt-9 pb-16 sm:pb-20"}`}>
          {/* Top Row: Spacer / Center Crest / Right Naval Crest */}
          <div className="w-full grid grid-cols-3 items-start gap-2">
            <div />
            <div className="flex flex-col items-center">
              <svg className="w-10 h-6 sm:w-14 sm:h-8" viewBox="0 0 72 46" fill="none">
                <polygon points="36,4 12,38 60,38" fill="#071d3d" />
                <polygon points="52,16 38,38 66,38" fill="#13417e" opacity="0.88" />
                <polygon points="36,4 30,16 36,13 42,16" fill="#ffffff" />
              </svg>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="hidden sm:inline-flex flex-col w-6 h-2.5 overflow-hidden rounded-[2px] border border-black/10">
                  <span className="flex-1 bg-[#FF9933]" />
                  <span className="flex-1 bg-white" />
                  <span className="flex-1 bg-[#138808]" />
                </span>
                <span className="text-xs sm:text-base font-black tracking-tight text-[#071d3d]">
                  MountainRun.in
                </span>
                <span className="hidden sm:inline-flex flex-col w-6 h-2.5 overflow-hidden rounded-[2px] border border-black/10">
                  <span className="flex-1 bg-[#FF9933]" />
                  <span className="flex-1 bg-white" />
                  <span className="flex-1 bg-[#138808]" />
                </span>
              </div>
            </div>
            <div className="flex justify-end">
              <NavalCrestSvg />
            </div>
          </div>

          {/* Main Navy Day Title */}
          <h2
            className={`font-black uppercase tracking-wide text-[#071d3d] leading-none mt-1 ${
              isPortrait ? "text-2xl sm:text-4xl" : "text-3xl sm:text-5xl"
            }`}
            style={{ fontFamily: "'Cinzel', 'Montserrat', serif" }}
          >
            INDIAN NAVY DAY
          </h2>

          {/* Navy Ribbon: VIRTUAL RUN 2026 */}
          <div className="mt-2 inline-flex items-center justify-center bg-[#071d3d] border border-[#d4a024] px-6 sm:px-10 py-1 sm:py-1.5 rounded-sm shadow-md">
            <span className="text-[0.65rem] sm:text-sm font-extrabold uppercase tracking-[0.22em] text-white">
              VIRTUAL RUN 2026
            </span>
          </div>

          <div className="text-base sm:text-xl text-[#071d3d] mt-1 leading-none">⚓</div>

          {/* Gold Ribbon: FINISHER CERTIFICATE */}
          <div
            className="mt-2 px-6 sm:px-12 py-1.5 sm:py-2 rounded-md border border-[#8a6204] shadow-md"
            style={{
              background: "linear-gradient(90deg, #b8860b 0%, #f3cf65 30%, #ffe694 50%, #f3cf65 70%, #b8860b 100%)",
            }}
          >
            <span className="text-xs sm:text-lg font-black uppercase tracking-[0.2em] text-[#071d3d]">
              FINISHER CERTIFICATE
            </span>
          </div>

          {/* Certification Intro */}
          <p className="mt-4 sm:mt-5 text-xs sm:text-sm font-semibold text-[#2b3e58]">
            This is to certify that
          </p>

          {/* Participant Name (Responsive & Auto-Wrapping) */}
          <div className="mt-1 px-4 max-w-xl sm:max-w-2xl">
            <p
              className={`font-bold text-[#071d3d] break-words leading-tight ${
                isPortrait ? "text-3xl sm:text-5xl" : "text-4xl sm:text-6xl"
              }`}
              style={{
                fontFamily: "'Great Vibes', 'Dancing Script', cursive",
                textShadow: "0 1px 2px rgba(7,29,61,0.12)",
              }}
            >
              {data.runnerName}
            </p>
            <div className="h-[1.5px] w-44 sm:w-72 mx-auto mt-1 bg-gradient-to-r from-transparent via-[#c8961e] to-transparent" />
          </div>

          <p className="mt-2.5 text-xs sm:text-sm font-semibold text-[#1e293b]">
            has successfully completed the
          </p>
          <p className="text-sm sm:text-xl font-black text-[#071d3d] tracking-tight">
            Indian Navy Day Virtual Run 2026
          </p>

          {/* 3 Clean Stat Cards */}
          <div
            className={`mt-5 w-full max-w-xl grid gap-2.5 sm:gap-4 ${
              isPortrait ? "grid-cols-1" : "grid-cols-3"
            }`}
          >
            <div className="rounded-xl border border-[#b8cce0] bg-white/90 backdrop-blur-sm px-3 py-2.5 sm:py-3 shadow-sm">
              <p className="text-[0.55rem] sm:text-[0.65rem] font-extrabold uppercase tracking-[0.16em] text-slate-500">
                🏃 DISTANCE
              </p>
              <p className="text-sm sm:text-lg font-black text-[#071d3d] mt-0.5">
                {formatDistanceLabel(data.distance)}
              </p>
              <p className="text-[0.55rem] font-extrabold uppercase tracking-wider text-[#c8961e]">
                {getActivityLabel(data.activityType, data.distance)}
              </p>
            </div>

            <div className="rounded-xl border border-[#b8cce0] bg-white/90 backdrop-blur-sm px-3 py-2.5 sm:py-3 shadow-sm">
              <p className="text-[0.55rem] sm:text-[0.65rem] font-extrabold uppercase tracking-[0.16em] text-slate-500">
                ⏱️ FINISH TIME
              </p>
              <p className="text-sm sm:text-lg font-black font-mono text-[#071d3d] mt-0.5">
                {formatFinishTime(data.finishTimeSeconds)}
              </p>
              <p className="text-[0.55rem] font-extrabold uppercase tracking-wider text-[#c8961e]">
                VERIFIED TIMING
              </p>
            </div>

            <div className="rounded-xl border border-[#b8cce0] bg-white/90 backdrop-blur-sm px-3 py-2.5 sm:py-3 shadow-sm">
              <p className="text-[0.55rem] sm:text-[0.65rem] font-extrabold uppercase tracking-[0.16em] text-slate-500">
                📅 EVENT PERIOD
              </p>
              <p className="text-sm sm:text-base font-black text-[#071d3d] mt-0.5">
                4 – 10 DEC 2026
              </p>
              <p className="text-[0.55rem] font-extrabold uppercase tracking-wider text-[#c8961e]">
                BIB: {data.bibNumber}
              </p>
            </div>
          </div>

          {/* Bottom Row: QR Code / Center Naval Seal / Director Signature */}
          <div
            className={`mt-6 w-full max-w-md grid items-end gap-4 ${
              isPortrait ? "grid-cols-1 justify-items-center" : "grid-cols-3"
            }`}
          >
            {/* QR Code */}
            <div className="flex flex-col items-center">
              <div className="rounded-lg border-2 border-[#c8961e] bg-white p-1 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrUrl} alt="Verify Certificate QR" className="w-14 h-14 sm:w-16 sm:h-16" />
              </div>
              <p className="text-[0.55rem] font-extrabold uppercase tracking-wider text-[#071d3d] mt-1">
                Verify Certificate
              </p>
            </div>

            {/* Center Laurel Runner Seal */}
            <div className="flex flex-col items-center justify-center">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-[#d4a024] bg-white/95 shadow-md flex flex-col items-center justify-center">
                <span className="text-[0.45rem] font-black uppercase tracking-widest text-[#071d3d]">OFFICIAL</span>
                <span className="text-lg sm:text-xl leading-none my-0.5 text-[#c8961e]">⚓</span>
                <span className="text-[0.45rem] font-black uppercase tracking-widest text-[#071d3d]">FINISHER</span>
              </div>
            </div>

            {/* Event Director Signature */}
            <div className="flex flex-col items-center">
              <p
                className="text-xl sm:text-2xl font-bold text-[#071d3d] leading-none"
                style={{ fontFamily: "'Dancing Script', cursive" }}
              >
                Mountain Run
              </p>
              <div className="h-0.5 w-28 sm:w-32 bg-[#c8961e] my-1" />
              <p className="text-[0.65rem] font-extrabold text-[#071d3d]">Event Director</p>
              <p className="text-[0.55rem] font-bold text-slate-600">MountainRun.in</p>
            </div>
          </div>
        </div>

        {/* Sweeping Bottom Navy & Gold Wave */}
        <svg className="pointer-events-none absolute bottom-0 left-0 w-full h-14 sm:h-20 z-10" viewBox="0 0 1200 120" preserveAspectRatio="none">
          <path d="M0 34 Q360 78 1200 12 V120 H0 Z" fill="#0b356e" />
          <path d="M0 48 Q420 84 1200 26 V120 H0 Z" fill="#071d3d" />
          <path d="M0 34 Q360 78 1200 12" stroke="#e7be4c" strokeWidth="4" fill="none" />
        </svg>

        {/* Bottom Footer Text inside Navy Wave */}
        <div className="relative z-20 -mt-9 sm:-mt-10 pb-2.5 px-5 sm:px-8 flex flex-wrap items-center justify-between gap-2 text-[0.55rem] sm:text-xs font-mono font-bold text-slate-200">
          <span>CERT ID: {cleanCertNumber} • BIB: {data.bibNumber}</span>
          <span className="text-[#f5d77f]">VERIFIED BY MOUNTAINRUN.IN</span>
        </div>
      </article>
    </div>
  );
}
