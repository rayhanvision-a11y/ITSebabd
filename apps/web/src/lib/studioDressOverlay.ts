/**
 * Local, zero-API studio dress overlay engine.
 * Finds the person's neck/shoulder anchor from the transparent cutout's alpha mask
 * and draws a shaded, realistic passport-studio garment (Shirt, Blazer, Tie & Suit,
 * Panjabi, Hijab, or Saree) aligned to their shoulders and collar.
 */

export function detectNeckAnchor(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): { neckX: number; collarY: number; shoulderW: number } {
  const { data } = ctx.getImageData(0, 0, w, h);

  let headTopY = -1;
  const rowBounds: { minX: number; maxX: number; width: number }[] = [];

  for (let y = 0; y < h; y++) {
    let minX = w;
    let maxX = -1;
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 45) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
    const width = maxX >= minX ? maxX - minX + 1 : 0;
    if (headTopY === -1 && width > w * 0.08) {
      headTopY = y;
    }
    rowBounds.push({ minX, maxX, width });
  }

  if (headTopY === -1) {
    return { neckX: w / 2, collarY: h * 0.62, shoulderW: w * 0.78 };
  }

  // Find neck (narrowest row below head center, between +18% and +42% of height)
  const searchStart = Math.min(h - 1, headTopY + Math.round(h * 0.18));
  const searchEnd = Math.min(h - 1, headTopY + Math.round(h * 0.44));
  let neckY = Math.round(h * 0.56);
  let minNeckW = w;
  let neckCenterX = w / 2;

  for (let y = searchStart; y <= searchEnd; y++) {
    const rb = rowBounds[y];
    if (rb.width > w * 0.08 && rb.width < minNeckW) {
      minNeckW = rb.width;
      neckY = y;
      neckCenterX = (rb.minX + rb.maxX) / 2;
    }
  }

  // Collar sits slightly below narrowest neck point
  const collarY = Math.min(h * 0.75, neckY + Math.round(h * 0.055));
  const shoulderRow = rowBounds[Math.min(h - 1, Math.round(collarY + h * 0.08))];
  const shoulderW = Math.max(w * 0.72, shoulderRow?.width || w * 0.78);

  return { neckX: neckCenterX, collarY, shoulderW };
}

export function drawStudioDress(
  ctx: CanvasRenderingContext2D,
  dressId: string,
  w: number,
  h: number,
  neckX: number,
  collarY: number,
  shoulderW: number
) {
  if (dressId === "current") return;

  ctx.save();

  const halfS = Math.min(w * 0.48, shoulderW * 0.54);
  const shY = collarY + h * 0.09;

  // Helper: base torso silhouette path
  const traceTorso = () => {
    ctx.beginPath();
    ctx.moveTo(neckX - halfS * 0.34, collarY);
    ctx.quadraticCurveTo(neckX - halfS * 0.75, shY * 0.96, neckX - halfS, shY + h * 0.04);
    ctx.lineTo(neckX - halfS * 1.08, h + 4);
    ctx.lineTo(neckX + halfS * 1.08, h + 4);
    ctx.lineTo(neckX + halfS, shY + h * 0.04);
    ctx.quadraticCurveTo(neckX + halfS * 0.75, shY * 0.96, neckX + halfS * 0.34, collarY);
    ctx.quadraticCurveTo(neckX, collarY + h * 0.06, neckX - halfS * 0.34, collarY);
    ctx.closePath();
  };

  if (dressId === "solid-shirt" || dressId === "check-shirt") {
    // Shirt body
    traceTorso();
    const grad = ctx.createLinearGradient(0, collarY, 0, h);
    if (dressId === "solid-shirt") {
      grad.addColorStop(0, "#f1f5f9");
      grad.addColorStop(1, "#cbd5e1");
    } else {
      grad.addColorStop(0, "#eff6ff");
      grad.addColorStop(1, "#bfdbfe");
    }
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle check pattern
    if (dressId === "check-shirt") {
      ctx.save();
      traceTorso();
      ctx.clip();
      ctx.strokeStyle = "rgba(30, 64, 175, 0.18)";
      ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 18) {
        ctx.beginPath();
        ctx.moveTo(x, collarY);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = collarY; y < h; y += 18) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Center placket & buttons
    ctx.strokeStyle = "rgba(15, 23, 42, 0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(neckX, collarY + 26);
    ctx.lineTo(neckX, h);
    ctx.stroke();

    for (let by = collarY + 46; by < h - 10; by += 36) {
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.arc(neckX, by, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Left & right shirt collars
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(15,23,42,0.22)";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(neckX - halfS * 0.34, collarY);
    ctx.lineTo(neckX - 38, collarY + 42);
    ctx.lineTo(neckX - 4, collarY + 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(neckX + halfS * 0.34, collarY);
    ctx.lineTo(neckX + 38, collarY + 42);
    ctx.lineTo(neckX + 4, collarY + 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (dressId === "blazer" || dressId === "tie-suit") {
    // Inner white shirt V-area
    traceTorso();
    ctx.fillStyle = "#f8fafc";
    ctx.fill();

    // Tie if tie-suit
    if (dressId === "tie-suit") {
      ctx.fillStyle = "#7f1d1d";
      ctx.beginPath();
      ctx.moveTo(neckX - 10, collarY + 26);
      ctx.lineTo(neckX + 10, collarY + 26);
      ctx.lineTo(neckX + 16, h);
      ctx.lineTo(neckX - 16, h);
      ctx.closePath();
      ctx.fill();

      // Tie knot
      ctx.fillStyle = "#991b1b";
      ctx.beginPath();
      ctx.moveTo(neckX - 13, collarY + 20);
      ctx.lineTo(neckX + 13, collarY + 20);
      ctx.lineTo(neckX + 8, collarY + 34);
      ctx.lineTo(neckX - 8, collarY + 34);
      ctx.closePath();
      ctx.fill();
    }

    // Dark navy/charcoal suit jacket
    const suitGrad = ctx.createLinearGradient(0, collarY, 0, h);
    suitGrad.addColorStop(0, dressId === "blazer" ? "#1e293b" : "#111827");
    suitGrad.addColorStop(1, "#090d16");
    ctx.fillStyle = suitGrad;

    // Left jacket panel
    ctx.beginPath();
    ctx.moveTo(neckX - halfS * 0.34, collarY);
    ctx.quadraticCurveTo(neckX - halfS * 0.78, shY * 0.96, neckX - halfS, shY + h * 0.04);
    ctx.lineTo(neckX - halfS * 1.08, h + 4);
    ctx.lineTo(neckX - 4, h + 4);
    ctx.lineTo(neckX - 8, collarY + 95);
    ctx.closePath();
    ctx.fill();

    // Right jacket panel
    ctx.beginPath();
    ctx.moveTo(neckX + halfS * 0.34, collarY);
    ctx.quadraticCurveTo(neckX + halfS * 0.78, shY * 0.96, neckX + halfS, shY + h * 0.04);
    ctx.lineTo(neckX + halfS * 1.08, h + 4);
    ctx.lineTo(neckX + 4, h + 4);
    ctx.lineTo(neckX + 8, collarY + 95);
    ctx.closePath();
    ctx.fill();

    // Lapel highlights
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(neckX - halfS * 0.34, collarY);
    ctx.lineTo(neckX - 8, collarY + 95);
    ctx.moveTo(neckX + halfS * 0.34, collarY);
    ctx.lineTo(neckX + 8, collarY + 95);
    ctx.stroke();
  } else if (dressId === "panjabi") {
    traceTorso();
    const pGrad = ctx.createLinearGradient(0, collarY, 0, h);
    pGrad.addColorStop(0, "#fffbeb");
    pGrad.addColorStop(1, "#fde68a");
    ctx.fillStyle = pGrad;
    ctx.fill();

    // Mandarin collar
    ctx.fillStyle = "#fef3c7";
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(neckX - 46, collarY - 4);
    ctx.quadraticCurveTo(neckX, collarY + 26, neckX + 46, collarY - 4);
    ctx.lineTo(neckX + 46, collarY + 14);
    ctx.quadraticCurveTo(neckX, collarY + 42, neckX - 46, collarY + 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Embroidered placket
    ctx.fillStyle = "#d97706";
    ctx.fillRect(neckX - 11, collarY + 26, 22, 110);
    ctx.fillStyle = "#fffbeb";
    for (let by = collarY + 44; by < collarY + 125; by += 26) {
      ctx.beginPath();
      ctx.arc(neckX, by, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (dressId === "hijab") {
    // Modest hijab drape around neck & shoulders
    traceTorso();
    const hGrad = ctx.createLinearGradient(0, collarY - 30, 0, h);
    hGrad.addColorStop(0, "#1e293b");
    hGrad.addColorStop(1, "#0f172a");
    ctx.fillStyle = hGrad;
    ctx.fill();

    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.ellipse(neckX, collarY + 28, halfS * 0.52, 48, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (dressId === "saree") {
    traceTorso();
    const sGrad = ctx.createLinearGradient(0, collarY, 0, h);
    sGrad.addColorStop(0, "#be123c");
    sGrad.addColorStop(1, "#881337");
    ctx.fillStyle = sGrad;
    ctx.fill();

    // Gold-bordered saree pallu diagonal drape
    ctx.save();
    traceTorso();
    ctx.clip();
    ctx.fillStyle = "#e11d48";
    ctx.beginPath();
    ctx.moveTo(neckX - halfS * 0.9, shY - 10);
    ctx.lineTo(neckX - halfS * 0.2, collarY + 10);
    ctx.lineTo(neckX + halfS * 0.9, h);
    ctx.lineTo(neckX - halfS * 0.1, h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(neckX - halfS * 0.2, collarY + 10);
    ctx.lineTo(neckX + halfS * 0.9, h);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
