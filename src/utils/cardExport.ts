import { CONTACT_CARD, getCardShareUrl, getPublicBaseUrl } from "../data/contactCard";

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function foldVCardLine(line: string): string {
  if (line.length <= 75) return line;
  const parts: string[] = [];
  parts.push(line.slice(0, 75));
  let idx = 75;
  while (idx < line.length) {
    parts.push(" " + line.slice(idx, idx + 74));
    idx += 74;
  }
  return parts.join("\r\n");
}

/**
 * Generates and downloads a vCard 3.0 (.vcf) file with photo, phone numbers, email, and socials.
 */
export async function downloadVCard(): Promise<void> {
  let photoBase64 = "";
  try {
    const res = await fetch(CONTACT_CARD.vcfAvatarUrl);
    if (res.ok) {
      const buf = await res.arrayBuffer();
      photoBase64 = arrayBufferToBase64(buf);
    }
  } catch {
    // Proceed without photo if offline/unavailable
  }

  const cardUrl = getCardShareUrl();
  const lines: string[] = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${CONTACT_CARD.lastName};${CONTACT_CARD.firstName};;;`,
    `FN:${CONTACT_CARD.fullName}`,
    `ORG:${CONTACT_CARD.organization}`,
    `TITLE:${CONTACT_CARD.role}`,
    ...CONTACT_CARD.phones.map(
      (p) => `TEL;TYPE=${p.type},VOICE:${p.tel}`,
    ),
    `EMAIL;TYPE=INTERNET,PREF:${CONTACT_CARD.email}`,
    `URL:${cardUrl}`,
    `NOTE:${CONTACT_CARD.tagline}`,
  ];

  const linkedIn = CONTACT_CARD.socials.find((s) => s.key === "linkedin");
  const github = CONTACT_CARD.socials.find((s) => s.key === "github");
  if (linkedIn) lines.push(`X-SOCIALPROFILE;TYPE=linkedin:${linkedIn.url}`);
  if (github) lines.push(`X-SOCIALPROFILE;TYPE=github:${github.url}`);

  if (photoBase64) {
    lines.push(foldVCardLine(`PHOTO;ENCODING=b;TYPE=JPEG:${photoBase64}`));
  }

  lines.push("END:VCARD");

  const vcardContent = lines.join("\r\n") + "\r\n";
  const blob = new Blob([vcardContent], { type: "text/vcard;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "Pamuditha-Senanayaka.vcf";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(" ");
  let line = "";
  let currentY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
  }
  return currentY;
}

/**
 * Renders a high-resolution digital business card onto Canvas and downloads it as a PNG.
 */
export async function downloadCardAsPng(qrSvgEl: SVGSVGElement | null): Promise<void> {
  const width = 1080;
  const height = 1480;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#09090B");
  bg.addColorStop(0.55, "#111028");
  bg.addColorStop(1, "#09090B");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient glow circles
  const indigoGlow = ctx.createRadialGradient(220, 220, 20, 220, 220, 420);
  indigoGlow.addColorStop(0, "rgba(99, 102, 241, 0.25)");
  indigoGlow.addColorStop(1, "rgba(99, 102, 241, 0)");
  ctx.fillStyle = indigoGlow;
  ctx.fillRect(0, 0, width, height);

  const goldGlow = ctx.createRadialGradient(880, 1220, 20, 880, 1220, 380);
  goldGlow.addColorStop(0, "rgba(245, 203, 92, 0.18)");
  goldGlow.addColorStop(1, "rgba(245, 203, 92, 0)");
  ctx.fillStyle = goldGlow;
  ctx.fillRect(0, 0, width, height);

  // Outer card frame
  drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 48);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top accent pill
  ctx.fillStyle = "rgba(245, 203, 92, 0.14)";
  drawRoundedRect(ctx, 96, 96, 260, 46, 23);
  ctx.fill();
  ctx.fillStyle = "#F5CB5C";
  ctx.font = "600 20px Roboto, system-ui, sans-serif";
  ctx.fillText("DIGITAL CARD", 136, 127);

  // Circular Avatar
  const cx = width / 2;
  const cy = 320;
  const radius = 148;

  // Gold-indigo ring around avatar
  const ringGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  ringGrad.addColorStop(0, "#F5CB5C");
  ringGrad.addColorStop(1, "#6366F1");
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 8, 0, Math.PI * 2);
  ctx.fillStyle = ringGrad;
  ctx.fill();

  try {
    const avatarImg = await loadImage(CONTACT_CARD.avatarUrl);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(avatarImg, cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.restore();
  } catch {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#222052";
    ctx.fill();
  }

  // Name & Role
  ctx.textAlign = "center";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 56px Roboto, system-ui, sans-serif";
  ctx.fillText(CONTACT_CARD.fullName.toUpperCase(), cx, 550);

  ctx.fillStyle = "#F5CB5C";
  ctx.font = "500 26px Roboto, system-ui, sans-serif";
  ctx.fillText(CONTACT_CARD.role, cx, 600);

  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.font = "400 22px Roboto, system-ui, sans-serif";
  ctx.fillText(CONTACT_CARD.organization, cx, 642);

  // Tagline
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.font = "italic 23px Roboto, system-ui, sans-serif";
  drawWrappedText(ctx, `"${CONTACT_CARD.tagline}"`, cx, 704, 820, 32);

  // Divider
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, 770);
  ctx.lineTo(width - 96, 770);
  ctx.stroke();

  // Contact Details rows
  ctx.textAlign = "left";
  const rows: Array<{ label: string; value: string }> = [
    ...CONTACT_CARD.phones.map((p) => ({ label: p.label.toUpperCase(), value: p.value })),
    { label: "EMAIL", value: CONTACT_CARD.email },
    { label: "PORTFOLIO", value: getPublicBaseUrl().replace(/^https?:\/\//, "") || "pamudithasenanayaka" },
  ];

  let rowY = 835;
  for (const row of rows) {
    drawRoundedRect(ctx, 96, rowY - 40, width - 192, 86, 20);
    ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "rgba(245, 203, 92, 0.85)";
    ctx.font = "600 17px Roboto, system-ui, sans-serif";
    ctx.fillText(row.label, 128, rowY - 10);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "500 28px Roboto, system-ui, sans-serif";
    ctx.fillText(row.value, 128, rowY + 26);

    rowY += 104;
  }

  // Bottom QR box
  if (qrSvgEl) {
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(qrSvgEl);
    const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const svgUrl = URL.createObjectURL(svgBlob);
    try {
      const qrImg = await loadImage(svgUrl);
      const qrBoxSize = 152;
      const qrX = width - 96 - qrBoxSize;
      const qrY = height - 96 - qrBoxSize;
      drawRoundedRect(ctx, qrX - 14, qrY - 14, qrBoxSize + 28, qrBoxSize + 28, 22);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.drawImage(qrImg, qrX, qrY, qrBoxSize, qrBoxSize);

      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
      ctx.font = "600 18px Roboto, system-ui, sans-serif";
      ctx.fillText("SCAN QR TO SAVE CONTACT", 96, qrY + 72);
      ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
      ctx.font = "500 22px Roboto, system-ui, sans-serif";
      ctx.fillText("Mr.SIGMA Group · Sri Lanka & UK", 96, qrY + 108);
    } finally {
      URL.revokeObjectURL(svgUrl);
    }
  }

  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = "Pamuditha-Senanayaka-Card.png";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
