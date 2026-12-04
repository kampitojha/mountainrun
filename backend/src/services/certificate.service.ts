import { env } from "../config/env.js";

export type CertificateRenderData = {
  certificateNumber: string;
  runnerName: string;
  eventTitle: string;
  distance: string;
  activityType?: string;
  bibNumber: string;
  finishTimeLabel: string;
  issuedAtLabel: string;
  verifyUrl: string;
};

export function createCertificateNumber(bibNumber: string) {
  const year = new Date().getFullYear();
  return `MR-${year}-${bibNumber.replace(/[^A-Z0-9]/gi, "").toUpperCase()}`;
}

export function createCertificateQrPayload(certificateNumber: string) {
  const verifyUrl = buildCertificatePublicUrl(certificateNumber);
  return JSON.stringify({
    issuer: "Mountain Run",
    certificateNumber,
    verifyUrl,
  });
}

export function buildCertificatePublicUrl(certificateNumber: string) {
  const base = env.frontendUrl.replace(/\/$/, "");
  return `${base}/certificates/${encodeURIComponent(certificateNumber)}`;
}

export function formatFinishTime(seconds: number | null | undefined) {
  if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) {
    return "—";
  }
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

export function toCertificateRenderData(input: {
  certificateNumber: string;
  runnerName: string;
  eventTitle: string;
  distance: string;
  activityType?: string;
  bibNumber: string;
  finishTimeSeconds?: number | null;
  issuedAt?: Date | null;
}): CertificateRenderData {
  const issued = input.issuedAt ?? new Date();
  return {
    certificateNumber: input.certificateNumber,
    runnerName: input.runnerName,
    eventTitle: input.eventTitle,
    distance: input.distance,
    activityType: input.activityType || "running",
    bibNumber: input.bibNumber,
    finishTimeLabel: formatFinishTime(input.finishTimeSeconds),
    issuedAtLabel: issued.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    verifyUrl: buildCertificatePublicUrl(input.certificateNumber),
  };
}

/** HTML email body for certificate delivery — matching reference certificate design with full responsiveness. */
export function buildCertificateEmailHtml(data: CertificateRenderData) {
  if (
    data.eventTitle.toLowerCase().includes("unity") ||
    data.eventTitle.toLowerCase().includes("ekta") ||
    data.eventTitle.toLowerCase().includes("sardar")
  ) {
    return buildUnityDayCertificateEmailHtml(data);
  }
  if (data.eventTitle.toLowerCase().includes("gandhi")) {
    return buildGandhiJayantiCertificateEmailHtml(data);
  }
  if (data.eventTitle.toLowerCase().includes("navy")) {
    return buildNavyDayCertificateEmailHtml(data);
  }

  const DARK_GREEN = "#0d3829";
  const ACCENT_GREEN = "#134e3a";
  const GOLD = "#c9a227";
  const BRIGHT_GOLD = "#e5b83b";
  const CREAM = "#fcfaf5";
  const WARM_BG = "#f5f0e6";
  const MUTED = "#7a6e5a";
  const BORDER_COLOR = "#d9cdb0";
  const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=140x140&margin=0&color=0d3829&bgcolor=fcfaf5&data=${encodeURIComponent(data.verifyUrl)}`;

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your Mountain Run Certificate of Achievement</title>
  <style type="text/css">
    @import url('https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&family=Cinzel:wght@700;900&family=Plus+Jakarta+Sans:wght@400;600;700;800;900&display=swap');
    
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; background-color: #e9e4d8; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    
    @media only screen and (max-width: 640px) {
      .email-container { width: 100% !important; max-width: 100% !important; border-radius: 12px !important; }
      .cert-padding { padding: 20px 16px !important; }
      .runner-name { font-size: 34px !important; line-height: 1.2 !important; }
      .stat-grid-cell { display: block !important; width: 100% !important; border-right: none !important; border-bottom: 1px solid ${BORDER_COLOR} !important; padding: 12px 6px !important; }
      .stat-grid-cell-last { border-bottom: none !important; }
      .sign-col { display: block !important; width: 100% !important; text-align: center !important; margin-bottom: 16px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#e9e4d8;">

  <!-- Preheader preview text -->
  <div style="display:none;font-size:1px;color:#e9e4d8;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">
    Official Certificate of Achievement for ${escapeHtml(data.runnerName)} — ${escapeHtml(data.distance)} in ${escapeHtml(data.eventTitle)}. 🏅 Verified Finisher Credential.
  </div>

  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#e9e4d8;padding:24px 8px;">
    <tr>
      <td align="center">
        <!-- Main Certificate Container with Dual Luxury Gold/Emerald Border -->
        <table class="email-container" width="640" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;width:100%;background-color:${CREAM};border-radius:20px;overflow:hidden;box-shadow:0 16px 48px rgba(13,56,41,0.22);border:3px solid ${GOLD};">

          <!-- ══════ TOP HEADER SECTION WITH BADGE & MOUNTAINS ══════ -->
          <tr>
            <td style="padding:0;background:linear-gradient(180deg, #f7f3e8 0%, ${CREAM} 100%);">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <!-- Left: Hanging Green Ribbon Badge -->
                  <td width="25%" align="left" valign="top" style="padding:16px 0 0 20px;">
                    <table cellpadding="0" cellspacing="0" border="0" style="width:72px;">
                      <tr>
                        <td style="background-color:${DARK_GREEN};border:2px solid ${GOLD};border-bottom:none;border-radius:6px 6px 0 0;padding:10px 4px 6px;text-align:center;box-shadow:0 4px 10px rgba(0,0,0,0.15);">
                          <div style="font-size:14px;color:${BRIGHT_GOLD};line-height:1;margin-bottom:2px;">▲▲</div>
                          <p style="margin:0;font-size:9px;font-weight:900;letter-spacing:0.18em;text-transform:uppercase;color:${BRIGHT_GOLD};line-height:1.2;">RUN</p>
                          <p style="margin:0;font-size:7px;font-weight:800;letter-spacing:0.15em;text-transform:uppercase;color:#ffffff;line-height:1.2;">WITH</p>
                          <p style="margin:0;font-size:8px;font-weight:900;letter-spacing:0.18em;text-transform:uppercase;color:${BRIGHT_GOLD};line-height:1.2;">PRIDE</p>
                          <p style="margin:3px 0 0;font-size:10px;color:${BRIGHT_GOLD};">★</p>
                        </td>
                      </tr>
                      <!-- Ribbon chevron cut -->
                      <tr>
                        <td style="height:14px;background-color:${DARK_GREEN};border-left:2px solid ${GOLD};border-right:2px solid ${GOLD};clip-path:polygon(0 0, 100% 0, 50% 100%);border-bottom:2px solid ${GOLD};"></td>
                      </tr>
                    </table>
                  </td>

                  <!-- Center: Mountain Run Logo Crest -->
                  <td width="50%" align="center" valign="top" style="padding:24px 8px 12px;">
                    <div style="display:inline-block;text-align:center;">
                      <!-- Stylized Mountains + Sun SVG / Icon -->
                      <div style="font-size:32px;line-height:1;margin-bottom:6px;">⛰️☀️</div>
                      <p style="margin:0;font-size:22px;font-weight:900;letter-spacing:0.15em;text-transform:uppercase;color:${DARK_GREEN};font-family:'Cinzel', Georgia, serif;line-height:1.1;">
                        MOUNTAIN <span style="color:#d97706;">RUN</span>
                      </p>
                      <p style="margin:4px 0 0;font-size:9px;font-weight:800;letter-spacing:0.3em;text-transform:uppercase;color:${MUTED};">
                        — RUN YOUR PRIDE —
                      </p>
                    </div>
                  </td>

                  <!-- Right: Mountain Silhouette Illustration Accent -->
                  <td width="25%" align="right" valign="top" style="padding:16px 20px 0 0;">
                    <div style="text-align:right;">
                      <p style="margin:0;font-size:16px;color:#c9a227;line-height:1;">🦅</p>
                      <p style="margin:2px 0 0;font-size:9px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${DARK_GREEN};">
                        ${escapeHtml(data.eventTitle)}
                      </p>
                      <div style="height:2px;background:linear-gradient(90deg, transparent, ${GOLD});margin-top:4px;width:80px;display:inline-block;"></div>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ CERTIFICATE OF ACHIEVEMENT TITLE ══════ -->
          <tr>
            <td style="padding:14px 28px 8px;text-align:center;">
              <h1 style="margin:0;font-size:36px;font-weight:900;letter-spacing:0.14em;text-transform:uppercase;color:${DARK_GREEN};font-family:'Cinzel', Georgia, serif;line-height:1.1;">
                CERTIFICATE
              </h1>
              <div style="margin:8px auto 0;display:inline-block;text-align:center;">
                <p style="margin:0;font-size:12px;font-weight:800;letter-spacing:0.35em;text-transform:uppercase;color:${GOLD};">
                  — ❖ OF ACHIEVEMENT ❖ —
                </p>
              </div>
            </td>
          </tr>

          <!-- ══════ RECIPIENT PRESENTATION & NAME ══════ -->
          <tr>
            <td class="cert-padding" style="padding:18px 36px 12px;text-align:center;">
              <p style="margin:0 0 10px;font-size:11px;font-weight:800;letter-spacing:0.28em;text-transform:uppercase;color:${MUTED};">
                THIS CERTIFICATE IS PROUDLY PRESENTED TO
              </p>

              <!-- Participant Name in Royal Calligraphy Script -->
              <div style="margin:6px auto 14px;display:inline-block;padding:4px 32px;border-top:2px solid ${GOLD};border-bottom:2px solid ${GOLD};">
                <p class="runner-name" style="margin:0;font-size:52px;font-family:'Dancing Script', 'Brush Script MT', 'Great Vibes', cursive;color:${DARK_GREEN};font-weight:700;line-height:1.2;text-shadow:0 1px 2px rgba(0,0,0,0.08);">
                  ${escapeHtml(data.runnerName)}
                </p>
              </div>

              <!-- Decorative Mountain Divider Accent -->
              <div style="margin:0 auto 12px;font-size:16px;color:${GOLD};line-height:1;">
                ▲ ▲ ▲
              </div>

              <!-- Completion Statement & Distance Pill -->
              <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;">
                <tr>
                  <td valign="middle" style="font-size:15px;color:#3d362a;padding-right:10px;font-weight:500;">
                    for successfully completing the
                  </td>
                  <td valign="middle">
                    <div style="background-color:${DARK_GREEN};border:1.5px solid ${GOLD};border-radius:24px;padding:6px 18px;display:inline-block;box-shadow:0 2px 8px rgba(13,56,41,0.2);">
                      <span style="font-size:15px;font-weight:900;color:#ffffff;letter-spacing:0.06em;">${escapeHtml(data.distance)}</span>
                    </div>
                  </td>
                  <td valign="middle" style="padding-left:10px;font-size:14px;color:${GOLD};">
                    🌿
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ 4-COLUMN STATS CARD (MATCHING REFERENCE IMAGE) ══════ -->
          <tr>
            <td class="cert-padding" style="padding:16px 32px 20px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;border:2px solid ${BORDER_COLOR};border-radius:16px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.05);">
                <tr>
                  <!-- 1. Distance -->
                  <td class="stat-grid-cell" width="25%" align="center" valign="middle" style="padding:16px 8px;border-right:1px solid ${BORDER_COLOR};">
                    <div style="font-size:22px;margin-bottom:4px;">🏔️</div>
                    <p style="margin:0;font-size:9px;font-weight:900;letter-spacing:0.18em;text-transform:uppercase;color:${MUTED};">DISTANCE</p>
                    <p style="margin:6px 0 0;font-size:16px;font-weight:900;color:${DARK_GREEN};">${escapeHtml(data.distance)}</p>
                  </td>

                  <!-- 2. Completion Time -->
                  <td class="stat-grid-cell" width="25%" align="center" valign="middle" style="padding:16px 8px;border-right:1px solid ${BORDER_COLOR};">
                    <div style="font-size:22px;margin-bottom:4px;">⏱️</div>
                    <p style="margin:0;font-size:9px;font-weight:900;letter-spacing:0.18em;text-transform:uppercase;color:${MUTED};">COMPLETION TIME</p>
                    <p style="margin:6px 0 0;font-size:15px;font-weight:900;color:${DARK_GREEN};font-family:Consolas,monospace;">${escapeHtml(data.finishTimeLabel)}</p>
                  </td>

                  <!-- 3. Activity Date -->
                  <td class="stat-grid-cell" width="25%" align="center" valign="middle" style="padding:16px 8px;border-right:1px solid ${BORDER_COLOR};">
                    <div style="font-size:22px;margin-bottom:4px;">📅</div>
                    <p style="margin:0;font-size:9px;font-weight:900;letter-spacing:0.18em;text-transform:uppercase;color:${MUTED};">ACTIVITY DATE</p>
                    <p style="margin:6px 0 0;font-size:14px;font-weight:800;color:${DARK_GREEN};">${escapeHtml(data.issuedAtLabel)}</p>
                  </td>

                  <!-- 4. Event -->
                  <td class="stat-grid-cell stat-grid-cell-last" width="25%" align="center" valign="middle" style="padding:16px 8px;">
                    <div style="font-size:22px;margin-bottom:4px;">🏅</div>
                    <p style="margin:0;font-size:9px;font-weight:900;letter-spacing:0.18em;text-transform:uppercase;color:${MUTED};">EVENT</p>
                    <p style="margin:6px 0 0;font-size:12px;font-weight:900;color:#c9a227;line-height:1.2;text-transform:uppercase;">${escapeHtml(data.eventTitle)}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ SIGNATURES & 3D WAX SEAL SECTION ══════ -->
          <tr>
            <td class="cert-padding" style="padding:14px 32px 18px;background:linear-gradient(180deg, ${CREAM} 0%, #f4ede1 100%);">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <!-- Left: Organizer Signature -->
                  <td class="sign-col" width="30%" align="center" valign="bottom">
                    <p style="margin:0;font-family:'Dancing Script', cursive;font-size:22px;color:${DARK_GREEN};font-weight:700;">Mountain Run Team</p>
                    <div style="height:1.5px;background:${GOLD};margin:6px auto 4px;width:130px;"></div>
                    <p style="margin:0;font-size:9px;font-weight:900;letter-spacing:0.16em;text-transform:uppercase;color:${DARK_GREEN};">MOUNTAIN RUN TEAM</p>
                    <p style="margin:2px 0 0;font-size:8px;color:${MUTED};text-transform:uppercase;">Organizer</p>
                  </td>

                  <!-- Center: Grand 3D Gold & Emerald Seal + Ribbon -->
                  <td class="sign-col" width="40%" align="center" valign="middle">
                    <div style="display:inline-block;width:96px;height:96px;border-radius:50%;background:linear-gradient(135deg, ${DARK_GREEN} 0%, #082118 100%);border:3px solid ${GOLD};box-shadow:0 6px 18px rgba(0,0,0,0.25);text-align:center;padding-top:12px;box-sizing:border-box;">
                      <p style="margin:0;font-size:8px;font-weight:900;letter-spacing:0.15em;text-transform:uppercase;color:#ffffff;">MOUNTAIN RUN</p>
                      <div style="font-size:16px;line-height:1;margin:4px 0 2px;">⛰️</div>
                      <p style="margin:0;font-size:7px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${BRIGHT_GOLD};">RUN YOUR PRIDE</p>
                      <p style="margin:2px 0 0;font-size:11px;color:${BRIGHT_GOLD};line-height:1;">★★★</p>
                    </div>
                  </td>

                  <!-- Right: Keep Running Signature -->
                  <td class="sign-col" width="30%" align="center" valign="bottom">
                    <p style="margin:0;font-family:'Dancing Script', cursive;font-size:22px;color:${DARK_GREEN};font-weight:700;">Keep Running</p>
                    <div style="height:1.5px;background:${GOLD};margin:6px auto 4px;width:130px;"></div>
                    <p style="margin:0;font-size:8.5px;font-weight:900;letter-spacing:0.12em;text-transform:uppercase;color:${DARK_GREEN};">KEEP RUNNING, KEEP INSPIRING</p>
                    <p style="margin:2px 0 0;font-size:8px;color:${MUTED};">Every Finish Has a Story ♥</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ QR CODE & VERIFICATION CTA ══════ -->
          <tr>
            <td style="padding:14px 28px 20px;text-align:center;background:#f4ede1;">
              <!-- QR Code Container -->
              <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 14px;">
                <tr>
                  <td align="center" style="background:#ffffff;padding:8px;border-radius:12px;border:1.5px solid ${BORDER_COLOR};box-shadow:0 4px 12px rgba(0,0,0,0.06);">
                    <img src="${qrImgUrl}" alt="Certificate QR" width="80" height="80" style="display:block;border-radius:6px;" />
                    <p style="margin:4px 0 0;font-size:8px;font-weight:900;letter-spacing:0.12em;text-transform:uppercase;color:${DARK_GREEN};">SCAN TO VERIFY</p>
                  </td>
                </tr>
              </table>

              <!-- Grand CTA Button -->
              <a href="${escapeHtml(data.verifyUrl)}"
                 style="display:inline-block;background:linear-gradient(135deg, ${DARK_GREEN} 0%, ${ACCENT_GREEN} 100%);color:#ffffff;text-decoration:none;padding:15px 38px;border-radius:50px;font-size:14px;font-weight:900;letter-spacing:0.08em;border:2px solid ${GOLD};box-shadow:0 6px 20px rgba(13,56,41,0.32);">
                🏆 &nbsp;VIEW &amp; DOWNLOAD E-CERTIFICATE
              </a>

              <p style="margin:12px 0 0;font-size:11px;font-family:Consolas, monospace;color:${MUTED};">
                CERTIFICATE NO: <strong style="color:${DARK_GREEN};">${escapeHtml(data.certificateNumber)}</strong> &nbsp;•&nbsp; BIB: <strong style="color:${DARK_GREEN};">${escapeHtml(data.bibNumber)}</strong>
              </p>
            </td>
          </tr>

          <!-- ══════ MEDAL & DISPATCH NOTICE CALLOUT ══════ -->
          <tr>
            <td style="padding:0 24px 24px;background:#f4ede1;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:linear-gradient(135deg, ${DARK_GREEN} 0%, #082118 100%);border:2px solid ${GOLD};border-radius:14px;overflow:hidden;box-shadow:0 6px 20px rgba(13,56,41,0.25);">
                <tr>
                  <td style="padding:18px 20px;">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <!-- Medal Icon -->
                        <td width="48" valign="middle" align="center" style="font-size:32px;line-height:1;padding-right:12px;">
                          🏅
                        </td>
                        <!-- Text Description -->
                        <td valign="middle" align="left">
                          <p style="margin:0;font-size:13px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;color:${BRIGHT_GOLD};line-height:1.2;">
                            FINISHER MEDAL &amp; GOODIES UPDATE
                          </p>
                          <p style="margin:4px 0 0;font-size:12px;color:#fdfaf3;line-height:1.5;">
                            Your official engraved physical finisher medal is being prepared! <strong>You will receive your Courier Tracking ID (Delhivery / DTDC) via email in a few days</strong> as soon as your package is dispatched.
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ FOOTER LEGAL DISCLAIMER ══════ -->
          <tr>
            <td style="background:${DARK_GREEN};padding:18px 24px;text-align:center;">
              <p style="margin:0 0 6px;font-size:9px;letter-spacing:0.12em;text-transform:uppercase;color:rgba(255,255,255,0.8);">
                THIS IS AN OFFICIAL VERIFIED DIGITAL E-CERTIFICATE ISSUED BY MOUNTAIN RUN.
              </p>
              <p style="margin:0;font-size:9px;color:rgba(255,255,255,0.45);line-height:1.6;">
                © ${new Date().getFullYear()} Mountain Run India. All rights reserved.<br/>
                Verify authenticity anytime at <a href="${escapeHtml(data.verifyUrl)}" style="color:${BRIGHT_GOLD};text-decoration:none;">${escapeHtml(data.verifyUrl)}</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** Dedicated, premium Gandhi Jayanti Victory Run 2026 Certificate email template */
export function buildGandhiJayantiCertificateEmailHtml(data: CertificateRenderData) {
  const DARK_GREEN = "#0d3829";
  const ACCENT_GREEN = "#134e3a";
  const GOLD = "#c9a227";
  const BRIGHT_GOLD = "#e5b83b";
  const CREAM = "#fcfbf7";
  const MUTED = "#7a6e5a";
  const BORDER_COLOR = "#d9cdb0";
  const SAFFRON = "#e67300";
  const INDIAN_GREEN = "#138808";

  // Official high-res master certificate image hosted on Cloudinary
  const certificateImgUrl = "https://res.cloudinary.com/yppcqzt6/image/upload/v1790861807/mountainrun/certificates/gandhi_cert_kampit_ojha_1790861788.png";

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Official Finisher Certificate — Gandhi Jayanti Victory Run 2026</title>
  <style type="text/css">
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800;900&family=Cinzel:wght@700;900&display=swap');
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; background-color: #ede8dc; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    @media only screen and (max-width: 640px) {
      .email-container { width: 100% !important; max-width: 100% !important; border-radius: 12px !important; }
      .mobile-padding { padding: 16px 14px !important; }
      .cta-button { display: block !important; width: 100% !important; text-align: center !important; margin-bottom: 10px !important; }
      .meta-cell { display: block !important; width: 100% !important; border-right: none !important; border-bottom: 1px solid ${BORDER_COLOR} !important; padding: 10px 8px !important; }
      .meta-cell-last { border-bottom: none !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#ede8dc;">

  <!-- Preheader text -->
  <div style="display:none;font-size:1px;color:#ede8dc;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">
    Official Certificate of Participation for ${escapeHtml(data.runnerName)} — Gandhi Jayanti Victory Run 2026 (${escapeHtml(data.distance)}). Verified Finisher Credential.
  </div>

  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ede8dc;padding:20px 8px;">
    <tr>
      <td align="center">
        <!-- Main Container -->
        <table class="email-container" width="680" cellpadding="0" cellspacing="0" border="0" style="max-width:680px;width:100%;background-color:${CREAM};border-radius:20px;overflow:hidden;box-shadow:0 18px 50px rgba(13,56,41,0.22);border:3px solid ${GOLD};">

          <!-- ══════ TOP TRICOLOR RIBBON ══════ -->
          <tr>
            <td style="padding:0;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="33.3%" height="5" style="background:#FF9933;"></td>
                  <td width="33.4%" height="5" style="background:#ffffff;"></td>
                  <td width="33.3%" height="5" style="background:#138808;"></td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ BRAND HEADER ══════ -->
          <tr>
            <td style="padding:18px 24px 14px;background:linear-gradient(180deg, #f7f3e8 0%, ${CREAM} 100%);border-bottom:1px solid ${BORDER_COLOR};">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="33%" align="left" valign="middle">
                    <p style="margin:0;font-size:10px;font-weight:900;letter-spacing:0.12em;text-transform:uppercase;color:${SAFFRON};line-height:1.2;">NATIONAL TRIBUTE</p>
                    <p style="margin:2px 0 0;font-size:9px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:${INDIAN_GREEN};line-height:1.2;">GANDHI JAYANTI 2026</p>
                  </td>
                  <td width="34%" align="center" valign="middle">
                    <div style="text-align:center;">
                      <div style="font-size:26px;line-height:1;margin-bottom:2px;">⛰️</div>
                      <p style="margin:0;font-size:19px;font-weight:900;letter-spacing:0.15em;text-transform:uppercase;color:${DARK_GREEN};font-family:'Cinzel', Georgia, serif;line-height:1.1;">
                        MOUNTAIN <span style="color:#d97706;">RUN</span>
                      </p>
                      <p style="margin:2px 0 0;font-size:8px;font-weight:800;letter-spacing:0.25em;text-transform:uppercase;color:${MUTED};">
                        RUN &bull; RIDE &bull; WALK &bull; EXPLORE
                      </p>
                    </div>
                  </td>
                  <td width="33%" align="right" valign="middle">
                    <p style="margin:0;font-size:9px;font-weight:900;letter-spacing:0.15em;text-transform:uppercase;color:${DARK_GREEN};">FIT INDIA</p>
                    <p style="margin:1px 0 0;font-size:8px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${GOLD};">HEALTHY INDIA</p>
                    <p style="margin:1px 0 0;font-size:7.5px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${MUTED};">STRONGER TOMORROW</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ CONGRATULATIONS GREETING BANNER ══════ -->
          <tr>
            <td class="mobile-padding" style="padding:22px 30px 14px;text-align:center;">
              <div style="display:inline-block;padding:4px 16px;border-radius:20px;background:#eef6f0;border:1px solid #c2e2c9;margin-bottom:10px;">
                <p style="margin:0;font-size:10px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:${DARK_GREEN};">
                  &#10003; OFFICIAL CREDENTIAL ISSUED &bull; VERIFIED FINISHER
                </p>
              </div>

              <h1 style="margin:0;font-size:26px;font-weight:900;color:${DARK_GREEN};line-height:1.25;font-family:'Cinzel', Georgia, serif;">
                Congratulations, ${escapeHtml(data.runnerName)}!
              </h1>
              <p style="margin:8px auto 0;font-size:13px;color:#4a4235;line-height:1.6;max-width:540px;">
                Your official Certificate of Participation for the <strong>Gandhi Jayanti Victory Run 2026</strong> has been verified, authenticated, and generated.
              </p>
            </td>
          </tr>

          <!-- ══════ OFFICIAL MASTER GRAPHIC CERTIFICATE SHOWCASE ══════ -->
          <tr>
            <td style="padding:8px 20px 18px;text-align:center;background:#0d3829;">
              <p style="margin:0 0 10px;font-size:11px;font-weight:800;letter-spacing:0.15em;text-transform:uppercase;color:${BRIGHT_GOLD};">
                &#9733; OFFICIAL VERIFIED E-CERTIFICATE &#9733;
              </p>

              <!-- High-Res Certificate Card with Gold Border & Shadow -->
              <div style="border:3px solid ${GOLD};border-radius:14px;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,0.45);max-width:620px;margin:0 auto;background:#ffffff;">
                <a href="${escapeHtml(data.verifyUrl)}" target="_blank" style="text-decoration:none;display:block;">
                  <img src="${certificateImgUrl}"
                       alt="Official Gandhi Jayanti Certificate — ${escapeHtml(data.runnerName)}"
                       width="620"
                       style="display:block;width:100%;height:auto;border:0;" />
                </a>
              </div>

              <p style="margin:10px 0 0;font-size:11px;color:#e5b83b;font-weight:700;">
                &#128070; Click certificate image to open full resolution &amp; zoom on portal
              </p>
            </td>
          </tr>

          <!-- ══════ PRIMARY ACTION BUTTONS ══════ -->
          <tr>
            <td class="mobile-padding" style="padding:20px 28px 14px;text-align:center;background:#f7f3e8;border-top:1px solid ${BORDER_COLOR};">
              <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;">
                <tr>
                  <td align="center">
                    <!-- View & Download Certificate Button -->
                    <a href="${escapeHtml(data.verifyUrl)}"
                       target="_blank"
                       class="cta-button"
                       style="display:inline-block;background:linear-gradient(135deg, ${DARK_GREEN} 0%, ${ACCENT_GREEN} 100%);color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:50px;font-size:13px;font-weight:900;letter-spacing:0.06em;border:2px solid ${GOLD};box-shadow:0 6px 18px rgba(13,56,41,0.28);margin:0 6px 8px;">
                      &#127942; &nbsp;VIEW &amp; DOWNLOAD CERTIFICATE (PNG)
                    </a>

                    <!-- Verify Online Button -->
                    <a href="${escapeHtml(data.verifyUrl)}"
                       target="_blank"
                       class="cta-button"
                       style="display:inline-block;background:#ffffff;color:${DARK_GREEN};text-decoration:none;padding:14px 24px;border-radius:50px;font-size:13px;font-weight:800;letter-spacing:0.04em;border:2px solid #b5a484;box-shadow:0 4px 12px rgba(0,0,0,0.06);margin:0 6px 8px;">
                      &#128279; &nbsp;VERIFY AUTHENTICITY ON LIVE PORTAL
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ ATHLETE CREDENTIAL SUMMARY CARD ══════ -->
          <tr>
            <td class="mobile-padding" style="padding:10px 28px 20px;background:#f7f3e8;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;border:2px solid ${BORDER_COLOR};border-radius:14px;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,0.05);">
                <tr>
                  <td colspan="4" style="background:#f2ede2;padding:10px 16px;border-bottom:1px solid ${BORDER_COLOR};">
                    <p style="margin:0;font-size:10px;font-weight:900;letter-spacing:0.16em;text-transform:uppercase;color:${DARK_GREEN};">
                      &#128221; &nbsp;OFFICIAL CREDENTIAL SUMMARY
                    </p>
                  </td>
                </tr>
                <tr>
                  <!-- Athlete -->
                  <td class="meta-cell" width="25%" align="center" valign="middle" style="padding:12px 8px;border-right:1px solid ${BORDER_COLOR};">
                    <p style="margin:0;font-size:9px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${MUTED};">ATHLETE</p>
                    <p style="margin:3px 0 0;font-size:13px;font-weight:900;color:${DARK_GREEN};">${escapeHtml(data.runnerName)}</p>
                  </td>

                  <!-- Bib Number -->
                  <td class="meta-cell" width="25%" align="center" valign="middle" style="padding:12px 8px;border-right:1px solid ${BORDER_COLOR};">
                    <p style="margin:0;font-size:9px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${MUTED};">BIB NUMBER</p>
                    <p style="margin:3px 0 0;font-size:13px;font-weight:900;color:${DARK_GREEN};font-family:Consolas,monospace;">${escapeHtml(data.bibNumber)}</p>
                  </td>

                  <!-- Distance -->
                  <td class="meta-cell" width="25%" align="center" valign="middle" style="padding:12px 8px;border-right:1px solid ${BORDER_COLOR};">
                    <p style="margin:0;font-size:9px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${MUTED};">DISTANCE</p>
                    <p style="margin:3px 0 0;font-size:13px;font-weight:900;color:${DARK_GREEN};">${escapeHtml(data.distance)}</p>
                  </td>

                  <!-- Time -->
                  <td class="meta-cell meta-cell-last" width="25%" align="center" valign="middle" style="padding:12px 8px;">
                    <p style="margin:0;font-size:9px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${MUTED};">FINISH TIME</p>
                    <p style="margin:3px 0 0;font-size:13px;font-weight:900;color:${DARK_GREEN};font-family:Consolas,monospace;">${escapeHtml(data.finishTimeLabel)}</p>
                  </td>
                </tr>
                <tr>
                  <td colspan="4" style="background:#faf7f0;padding:8px 16px;border-top:1px solid ${BORDER_COLOR};text-align:center;">
                    <p style="margin:0;font-size:10px;font-family:Consolas, monospace;color:${MUTED};">
                      CERTIFICATE ID: <strong style="color:${DARK_GREEN};">${escapeHtml(data.certificateNumber)}</strong> &nbsp;&bull;&nbsp; ISSUED: <strong>${escapeHtml(data.issuedAtLabel)}</strong>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ HEAVYWEIGHT 3D GANDHI MEDAL DISPATCH UPDATE ══════ -->
          <tr>
            <td style="padding:0 24px 20px;background:#f7f3e8;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:linear-gradient(135deg, ${DARK_GREEN} 0%, #061c14 100%);border:2px solid ${GOLD};border-radius:12px;overflow:hidden;box-shadow:0 6px 18px rgba(13,56,41,0.25);">
                <tr>
                  <td style="padding:14px 18px;">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td width="42" valign="middle" align="center" style="font-size:28px;line-height:1;padding-right:10px;">
                          &#127941;
                        </td>
                        <td valign="middle" align="left">
                          <p style="margin:0;font-size:11px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;color:${BRIGHT_GOLD};line-height:1.2;">
                            ANTIQUE BRONZE FINISHER MEDAL &bull; FREE DOORSTEP DELIVERY
                          </p>
                          <p style="margin:3px 0 0;font-size:11px;color:#fdfaf3;line-height:1.4;">
                            Your heavy 3D antique bronze finisher medal with custom tricolor ribbon is being prepared. Tracking ID will be emailed upon dispatch!
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ FOOTER COPYRIGHT & TRICOLOR STRIP ══════ -->
          <tr>
            <td style="background:${DARK_GREEN};padding:16px 20px;text-align:center;">
              <p style="margin:0 0 4px;font-size:9px;letter-spacing:0.12em;text-transform:uppercase;color:rgba(255,255,255,0.85);">
                OFFICIAL VERIFIED DIGITAL CREDENTIAL &bull; MOUNTAIN RUN INDIA
              </p>
              <p style="margin:0;font-size:8.5px;color:rgba(255,255,255,0.45);line-height:1.5;">
                &copy; 2026 Mountain Run. All rights reserved. &bull; <a href="${escapeHtml(data.verifyUrl)}" style="color:${BRIGHT_GOLD};text-decoration:none;">mountainrun.in</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:0;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="33.3%" height="4" style="background:#FF9933;"></td>
                  <td width="33.4%" height="4" style="background:#ffffff;"></td>
                  <td width="33.3%" height="4" style="background:#138808;"></td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** Dedicated, premium National Unity Day (Rashtriya Ekta Diwas) 2026 Certificate email template */
export function buildUnityDayCertificateEmailHtml(data: CertificateRenderData) {
  const SAFFRON = "#FF9933";
  const INDIAN_GREEN = "#138808";
  const NAVY = "#002248";
  const DARK_NAVY = "#0a192f";
  const GOLD = "#c9a227";
  const BRIGHT_GOLD = "#e5b83b";
  const CREAM = "#fcfbf7";

  // High-res pristine master certificate image hosted on Cloudinary CDN
  const certificateImgUrl = "https://res.cloudinary.com/yppcqzt6/image/upload/v1793500830/mountainrun/certificates/unity_cert_master_template_1793500811.png";

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Official Finisher Certificate — National Unity Day 2026</title>
  <style type="text/css">
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800;900&family=Cinzel:wght@700;900&family=Alex+Brush&display=swap');
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; background-color: #e8ecf2; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    @media only screen and (max-width: 640px) {
      .email-container { width: 100% !important; max-width: 100% !important; border-radius: 12px !important; }
      .hero-title { font-size: 24px !important; line-height: 1.2 !important; }
      .stat-cell { display: block !important; width: 100% !important; border-right: none !important; border-bottom: 1px solid #dbe2ea !important; padding: 12px 8px !important; }
      .stat-cell-last { border-bottom: none !important; }
      .action-btn { display: block !important; width: 100% !important; margin-bottom: 10px !important; text-align: center !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#e8ecf2;">

  <!-- Preheader text -->
  <div style="display:none;font-size:1px;color:#e8ecf2;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">
    Official Certificate of Participation for ${escapeHtml(data.runnerName)} — National Unity Day 2026 (${escapeHtml(data.distance)}). Verified Finisher Credential.
  </div>

  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#e8ecf2;padding:20px 8px;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table class="email-container" width="640" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;width:100%;background-color:${CREAM};border-radius:18px;overflow:hidden;box-shadow:0 18px 45px rgba(0,34,72,0.18);border:2px solid ${GOLD};">

          <!-- ══════ TOP TRICOLOR RIBBON HEADER ══════ -->
          <tr>
            <td style="padding:0;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="33.3%" height="5" style="background:${SAFFRON};"></td>
                  <td width="33.4%" height="5" style="background:#ffffff;"></td>
                  <td width="33.3%" height="5" style="background:${INDIAN_GREEN};"></td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ BRAND HEADER & SARDAR PATEL TRIBUTE BADGE ══════ -->
          <tr>
            <td style="padding:22px 24px 16px;background:linear-gradient(180deg, #ffffff 0%, #f4f7fb 100%);border-bottom:1px solid #e1e8f0;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="35%" align="left" valign="middle">
                    <p style="margin:0;font-size:9.5px;font-weight:900;letter-spacing:0.12em;text-transform:uppercase;color:${SAFFRON};line-height:1.2;">RASHTRIYA EKTA DIWAS</p>
                    <p style="margin:2px 0 0;font-size:9px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:${INDIAN_GREEN};line-height:1.2;">NATIONAL UNITY DAY 2026</p>
                  </td>
                  <td width="30%" align="center" valign="middle">
                    <div style="text-align:center;">
                      <p style="margin:0;font-size:17px;font-weight:900;letter-spacing:0.12em;text-transform:uppercase;color:${NAVY};font-family:'Cinzel', Georgia, serif;line-height:1.1;">
                        MOUNTAIN <span style="color:#d97706;">RUN</span>
                      </p>
                      <p style="margin:2px 0 0;font-size:7.5px;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#5a6878;">
                        RUN &bull; RIDE &bull; WALK &bull; EXPLORE
                      </p>
                    </div>
                  </td>
                  <td width="35%" align="right" valign="middle">
                    <span style="display:inline-block;padding:5px 10px;border-radius:20px;background:#eef6ee;border:1px solid #c3e2c3;font-size:9.5px;font-weight:800;color:${INDIAN_GREEN};letter-spacing:0.04em;">
                      &#10003; OFFICIALLY VERIFIED
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ CONGRATULATORY HERO BANNER ══════ -->
          <tr>
            <td style="padding:24px 24px 18px;text-align:center;background:linear-gradient(180deg, #f4f7fb 0%, #ffffff 100%);">
              <div style="display:inline-block;padding:5px 14px;border-radius:20px;background:#e8f0fe;border:1px solid #bfdbfe;font-size:11px;font-weight:800;letter-spacing:0.08em;color:${NAVY};margin-bottom:10px;">
                &#127470;&#127475; RUN FOR UNITY &bull; RUN FOR A STRONGER INDIA
              </div>
              <h1 class="hero-title" style="margin:0;font-size:27px;font-weight:900;color:${DARK_NAVY};letter-spacing:-0.02em;line-height:1.25;">
                Congratulations, ${escapeHtml(data.runnerName)}!
              </h1>
              <p style="margin:8px auto 0;font-size:13.5px;color:#3e4c59;line-height:1.6;max-width:540px;">
                Your official Certificate of Participation for <strong>National Unity Day 2026</strong> has been authenticated and generated.
              </p>
              <div style="margin:12px auto 0;max-width:480px;padding:8px 16px;background:#fff8ee;border-left:3px solid ${SAFFRON};border-radius:6px;font-size:11.5px;font-style:italic;color:#6b522e;text-align:center;">
                &ldquo;Unity is the foundation of a strong nation.&rdquo; &mdash; Sardar Vallabhbhai Patel
              </div>
            </td>
          </tr>

          <!-- ══════ OFFICIAL MASTER GRAPHIC CERTIFICATE SHOWCASE ══════ -->
          <tr>
            <td style="padding:4px 20px 22px;background:#ffffff;">
              <div style="border-radius:14px;overflow:hidden;border:2px solid ${GOLD};box-shadow:0 12px 30px rgba(0,34,72,0.22);background:#0a192f;position:relative;">
                <a href="${escapeHtml(data.verifyUrl)}" target="_blank" style="text-decoration:none;display:block;">
                  <img src="${certificateImgUrl}"
                       alt="Official National Unity Day Certificate — ${escapeHtml(data.runnerName)}"
                       width="600"
                       style="display:block;width:100%;height:auto;border:0;" />
                </a>
              </div>

              <!-- Certificate Sub-info Ribbon -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px;background:#f0f5fa;border-radius:10px;border:1px solid #d3e0ec;padding:10px 14px;">
                <tr>
                  <td align="left" valign="middle">
                    <p style="margin:0;font-size:11px;font-weight:700;color:${NAVY};">
                      Credential ID: <span style="font-family:monospace;font-weight:800;color:#003c80;">${escapeHtml(data.certificateNumber)}</span>
                    </p>
                    <p style="margin:2px 0 0;font-size:10px;color:#617282;">
                      Issued: ${escapeHtml(data.issuedAtLabel)} &bull; Bib: ${escapeHtml(data.bibNumber)}
                    </p>
                  </td>
                  <td align="right" valign="middle">
                    <a href="${escapeHtml(data.verifyUrl)}" target="_blank" style="display:inline-block;padding:6px 14px;border-radius:8px;background:${NAVY};color:#ffffff;font-size:11px;font-weight:800;text-decoration:none;">
                      View Live &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ 4-COLUMN STATS BAR ══════ -->
          <tr>
            <td style="padding:0 20px 20px;background:#ffffff;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f8fafc;border:1px solid #e1e8f0;border-radius:12px;overflow:hidden;">
                <tr>
                  <td class="stat-cell" width="25%" align="center" style="padding:14px 8px;border-right:1px solid #e1e8f0;">
                    <p style="margin:0;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;color:#e65100;">DISTANCE</p>
                    <p style="margin:4px 0 0;font-size:14px;font-weight:900;color:${NAVY};">${escapeHtml(data.distance)}</p>
                  </td>
                  <td class="stat-cell" width="25%" align="center" style="padding:14px 8px;border-right:1px solid #e1e8f0;">
                    <p style="margin:0;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;color:#0284c7;">TIME</p>
                    <p style="margin:4px 0 0;font-size:14px;font-weight:900;color:${NAVY};">${escapeHtml(data.finishTimeLabel)}</p>
                  </td>
                  <td class="stat-cell" width="25%" align="center" style="padding:14px 8px;border-right:1px solid #e1e8f0;">
                    <p style="margin:0;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;color:${INDIAN_GREEN};">ACTIVITY</p>
                    <p style="margin:4px 0 0;font-size:12px;font-weight:900;color:${NAVY};">${escapeHtml(
                      (data.activityType || "").toLowerCase().includes("cycl") ||
                      (data.activityType || "").toLowerCase().includes("bike") ||
                      (data.activityType || "").toLowerCase().includes("ride")
                        ? "CYCLING"
                        : (data.activityType || "").toLowerCase().includes("walk")
                        ? "WALKING"
                        : "RUNNING"
                    )}</p>
                  </td>
                  <td class="stat-cell stat-cell-last" width="25%" align="center" style="padding:14px 8px;">
                    <p style="margin:0;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;color:#7c3aed;">EVENT DATES</p>
                    <p style="margin:4px 0 0;font-size:11px;font-weight:900;color:${NAVY};">31 Oct - 9 Nov</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ ACTION DOCK ══════ -->
          <tr>
            <td style="padding:0 20px 24px;text-align:center;background:#ffffff;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center">
                    <a class="action-btn" href="${escapeHtml(data.verifyUrl)}" target="_blank" style="display:inline-block;padding:12px 24px;border-radius:10px;background:linear-gradient(135deg, ${NAVY} 0%, #0c3866 100%);color:#ffffff;font-size:12px;font-weight:900;letter-spacing:0.06em;text-decoration:none;border:1.5px solid ${BRIGHT_GOLD};margin:0 4px;box-shadow:0 4px 12px rgba(0,34,72,0.25);">
                      &#127942; DOWNLOAD HIGH-RES CERTIFICATE
                    </a>
                    <a class="action-btn" href="https://api.whatsapp.com/send?text=${encodeURIComponent(`🏅 Proud to share my official Mountain Run National Unity Day 2026 Certificate of Participation!\n\nVerify certificate here: ${data.verifyUrl}`)}" target="_blank" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#25D366;color:#ffffff;font-size:12px;font-weight:900;letter-spacing:0.04em;text-decoration:none;margin:0 4px;box-shadow:0 4px 12px rgba(37,211,102,0.3);">
                      &#128172; SHARE ON WHATSAPP
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ HEAVYWEIGHT 3D SARDAR PATEL FINISHER MEDAL DISPATCH ══════ -->
          <tr>
            <td style="padding:0 20px 22px;background:#f8fafc;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:linear-gradient(135deg, ${NAVY} 0%, #06172d 100%);border:2px solid ${GOLD};border-radius:12px;overflow:hidden;box-shadow:0 6px 18px rgba(0,34,72,0.25);">
                <tr>
                  <td style="padding:16px 20px;">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td width="48" valign="middle" align="center" style="padding-right:14px;">
                          <div style="width:44px;height:44px;border-radius:50%;background:rgba(201,162,39,0.2);border:2px solid ${BRIGHT_GOLD};text-align:center;line-height:44px;font-size:22px;">
                            &#127941;
                          </div>
                        </td>
                        <td valign="middle" align="left">
                          <p style="margin:0;font-size:11.5px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;color:${BRIGHT_GOLD};line-height:1.2;">
                            ANTIQUE BRONZE SARDAR PATEL 3D MEDAL &bull; FREE DOORSTEP DELIVERY
                          </p>
                          <p style="margin:4px 0 0;font-size:11px;color:#f0f5fa;line-height:1.45;">
                            Your exclusive 3D antique bronze Sardar Patel &amp; Statue of Unity Finisher Medal with custom woven tricolor neck ribbon is being packed for dispatch! Tracking details will be emailed upon shipping.
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══════ FOOTER COPYRIGHT & TRICOLOR STRIP ══════ -->
          <tr>
            <td style="background:${NAVY};padding:18px 20px;text-align:center;">
              <p style="margin:0 0 4px;font-size:9.5px;letter-spacing:0.12em;text-transform:uppercase;color:rgba(255,255,255,0.85);">
                OFFICIAL VERIFIED DIGITAL CREDENTIAL &bull; MOUNTAIN RUN INDIA
              </p>
              <p style="margin:0;font-size:9px;color:rgba(255,255,255,0.5);line-height:1.5;">
                &copy; 2026 Mountain Run. All rights reserved. &bull; <a href="${escapeHtml(data.verifyUrl)}" style="color:${BRIGHT_GOLD};text-decoration:none;">mountainrun.in</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:0;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="33.3%" height="5" style="background:${SAFFRON};"></td>
                  <td width="33.4%" height="5" style="background:#ffffff;"></td>
                  <td width="33.3%" height="5" style="background:${INDIAN_GREEN};"></td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** Dedicated Indian Navy Day Virtual Run 2026 Certificate email template */
export function buildNavyDayCertificateEmailHtml(data: CertificateRenderData) {
  const SAFFRON = "#FF9933";
  const INDIAN_GREEN = "#138808";
  const NAVY = "#071d3d";
  const SKY_BG = "#e8f3fc";
  const GOLD = "#c8961e";
  const BRIGHT_GOLD = "#f0c450";

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Official Finisher Certificate — Indian Navy Day Virtual Run 2026</title>
  <style type="text/css">
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800;900&family=Cinzel:wght@700;900&display=swap');
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; background-color: ${SKY_BG}; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    table { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    @media only screen and (max-width: 640px) {
      .email-container { width: 100% !important; max-width: 100% !important; border-radius: 12px !important; }
      .stat-cell { display: block !important; width: 100% !important; border-right: none !important; border-bottom: 1px solid #cbd5e1 !important; padding: 12px 8px !important; }
      .stat-cell-last { border-bottom: none !important; }
      .action-btn { display: block !important; width: 100% !important; text-align: center !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${SKY_BG};">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${SKY_BG};padding:20px 8px;">
    <tr>
      <td align="center">
        <table class="email-container" width="640" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;width:100%;background-color:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 18px 45px rgba(7,29,61,0.18);border:2px solid ${GOLD};">
          <tr>
            <td style="padding:0;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="33.3%" height="5" style="background:${SAFFRON};"></td>
                  <td width="33.4%" height="5" style="background:#ffffff;"></td>
                  <td width="33.3%" height="5" style="background:${INDIAN_GREEN};"></td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background:linear-gradient(135deg, ${NAVY} 0%, #0e356d 100%);padding:26px 24px;text-align:center;">
              <p style="margin:0;font-size:11px;font-weight:800;letter-spacing:0.22em;text-transform:uppercase;color:${BRIGHT_GOLD};">
                ⚓ MOUNTAINRUN.IN &bull; MARITIME PRIDE
              </p>
              <h1 style="margin:8px 0 4px;font-family:'Cinzel',Georgia,serif;font-size:26px;font-weight:900;letter-spacing:0.06em;color:#ffffff;">
                INDIAN NAVY DAY
              </h1>
              <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#bae6fd;">
                VIRTUAL RUN 2026 &bull; FINISHER CERTIFICATE
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 24px 20px;text-align:center;">
              <p style="margin:0 0 6px;font-size:13px;color:#475569;font-weight:600;">
                Congratulations,
              </p>
              <h2 style="margin:0 0 12px;font-size:26px;font-weight:900;color:${NAVY};">
                ${escapeHtml(data.runnerName)}
              </h2>
              <p style="margin:0 auto 22px;max-width:480px;font-size:14px;line-height:1.6;color:#334155;">
                Your GPS activity for the <strong>${escapeHtml(data.eventTitle)}</strong> has been verified! Your official Navy Day Finisher Certificate is ready to view and download in high resolution.
              </p>
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f8fbff;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;margin-bottom:24px;">
                <tr>
                  <td class="stat-cell" width="33.3%" style="padding:14px 10px;border-right:1px solid #cbd5e1;text-align:center;">
                    <p style="margin:0;font-size:10px;font-weight:800;letter-spacing:0.12em;color:#64748b;text-transform:uppercase;">DISTANCE</p>
                    <p style="margin:4px 0 0;font-size:16px;font-weight:900;color:${NAVY};">${escapeHtml(data.distance)}</p>
                  </td>
                  <td class="stat-cell" width="33.3%" style="padding:14px 10px;border-right:1px solid #cbd5e1;text-align:center;">
                    <p style="margin:0;font-size:10px;font-weight:800;letter-spacing:0.12em;color:#64748b;text-transform:uppercase;">FINISH TIME</p>
                    <p style="margin:4px 0 0;font-size:16px;font-weight:900;color:${NAVY};font-family:monospace;">${escapeHtml(data.finishTimeLabel)}</p>
                  </td>
                  <td class="stat-cell stat-cell-last" width="33.4%" style="padding:14px 10px;text-align:center;">
                    <p style="margin:0;font-size:10px;font-weight:800;letter-spacing:0.12em;color:#64748b;text-transform:uppercase;">BIB NUMBER</p>
                    <p style="margin:4px 0 0;font-size:14px;font-weight:900;color:${GOLD};font-family:monospace;">${escapeHtml(data.bibNumber)}</p>
                  </td>
                </tr>
              </table>
              <a class="action-btn" href="${escapeHtml(data.verifyUrl)}" target="_blank" style="display:inline-block;background:linear-gradient(90deg, ${GOLD} 0%, ${BRIGHT_GOLD} 100%);color:${NAVY};font-size:14px;font-weight:900;text-decoration:none;padding:14px 32px;border-radius:12px;letter-spacing:0.05em;text-transform:uppercase;">
                ⚓ View &amp; Download Certificate
              </a>
              <p style="margin:16px 0 0;font-size:11px;font-family:monospace;color:#64748b;">
                Certificate ID: <strong>${escapeHtml(data.certificateNumber)}</strong>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:${NAVY};padding:16px 20px;text-align:center;">
              <p style="margin:0;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:rgba(255,255,255,0.8);">
                OFFICIAL VERIFIED CREDENTIAL &bull; MOUNTAINRUN.IN
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

