/**
 * Client-side NID PDF extractor using pdfjs-dist.
 * Renders PDF pages at high resolution (2.5x), detects whether a page contains:
 *  - 2 vertically stacked NID sides (Front on top, Back on bottom — e.g. scanned A4 PDF)
 *  - 2 side-by-side NID sides (Front left, Back right — e.g. EC online NID PDF)
 *  - 1 card per page (e.g. 2-page PDF with Page 1 = Front, Page 2 = Back)
 * Slices each card cleanly to its exact outer ink border so both Front & Back
 * are immediately sized to standard 85.6 × 54 mm without clipping any text or border.
 */

export interface ExtractedPdfNidSet {
  frontRawUrl: string;
  frontCroppedUrl: string;
  backRawUrl: string | null;
  backCroppedUrl: string | null;
}

interface Band {
  start: number;
  end: number;
}

function findInkBands(counts: Int32Array, threshold: number, minLen: number, minGap: number): Band[] {
  const raw: Band[] = [];
  let inBand = false;
  let start = 0;

  for (let i = 0; i < counts.length; i++) {
    if (counts[i] >= threshold) {
      if (!inBand) {
        inBand = true;
        start = i;
      }
    } else if (inBand) {
      inBand = false;
      raw.push({ start, end: i - 1 });
    }
  }
  if (inBand) {
    raw.push({ start, end: counts.length - 1 });
  }

  // Merge bands separated by gaps smaller than minGap
  const merged: Band[] = [];
  for (const b of raw) {
    const prev = merged[merged.length - 1];
    if (prev && b.start - prev.end < minGap) {
      prev.end = b.end;
    } else {
      merged.push({ ...b });
    }
  }

  return merged.filter((b) => b.end - b.start + 1 >= minLen);
}

function sliceRegionWithTightBounds(
  srcCanvas: HTMLCanvasElement,
  rx0: number,
  ry0: number,
  rx1: number,
  ry1: number
): string | null {
  const ctx = srcCanvas.getContext("2d");
  if (!ctx) return null;

  const rw = Math.max(1, rx1 - rx0 + 1);
  const rh = Math.max(1, ry1 - ry0 + 1);
  const { data } = ctx.getImageData(rx0, ry0, rw, rh);

  let minX = rw;
  let maxX = -1;
  let minY = rh;
  let maxY = -1;

  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      const idx = (y * rw + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum < 205) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return null;

  // Crop tightly to the exact outer ink border of the card (2px safety margin so no border is clipped)
  const boxW = maxX - minX + 1;
  const boxH = maxY - minY + 1;
  const pad = 2;
  const sx = Math.max(0, rx0 + minX - pad);
  const sy = Math.max(0, ry0 + minY - pad);
  const sw = Math.min(srcCanvas.width - sx, boxW + pad * 2);
  const sh = Math.min(srcCanvas.height - sy, boxH + pad * 2);

  const needsRotate = sh > sw * 1.1;
  const out = document.createElement("canvas");
  out.width = needsRotate ? sh : sw;
  out.height = needsRotate ? sw : sh;
  const oCtx = out.getContext("2d");
  if (!oCtx) return null;

  oCtx.fillStyle = "#ffffff";
  oCtx.fillRect(0, 0, out.width, out.height);
  if (needsRotate) {
    oCtx.translate(out.width / 2, out.height / 2);
    oCtx.rotate((-90 * Math.PI) / 180);
    oCtx.drawImage(srcCanvas, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
  } else {
    oCtx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
  }

  return out.toDataURL("image/png");
}

function splitCardsFromPageCanvas(pageCanvas: HTMLCanvasElement): string[] {
  const w = pageCanvas.width;
  const h = pageCanvas.height;
  const ctx = pageCanvas.getContext("2d");
  if (!ctx) return [];

  const { data } = ctx.getImageData(0, 0, w, h);

  // Use strong ink threshold (lum < 195) so light scanner paper tint/noise in white gaps
  // does NOT merge the Front and Back NID cards into a single band.
  const rowCounts = new Int32Array(h);
  const colCounts = new Int32Array(w);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum < 195) {
        rowCounts[y]++;
        colCounts[x]++;
      }
    }
  }

  // 1. Check vertically stacked cards (e.g. Front on top, Back on bottom of A4 page).
  // Even blank interior rows of an NID card still have the left & right border lines (>= 3 dark px),
  // whereas the white gap between Front and Back has 0 dark px across >= 4% of page height.
  const vBands = findInkBands(
    rowCounts,
    3,
    Math.round(h * 0.12),
    Math.round(h * 0.04)
  );

  if (vBands.length >= 2) {
    const urls: string[] = [];
    for (const band of vBands) {
      const u = sliceRegionWithTightBounds(pageCanvas, 0, band.start, w - 1, band.end);
      if (u) urls.push(u);
    }
    if (urls.length >= 2) return urls;
  }

  // 2. Check horizontally side-by-side cards (e.g. Front left, Back right)
  const hBands = findInkBands(
    colCounts,
    3,
    Math.round(w * 0.22),
    Math.round(w * 0.03)
  );

  if (hBands.length >= 2) {
    const urls: string[] = [];
    for (const band of hBands) {
      const u = sliceRegionWithTightBounds(pageCanvas, band.start, 0, band.end, h - 1);
      if (u) urls.push(u);
    }
    if (urls.length >= 2) return urls;
  }

  // 3. Fallback valley split: if a single detected vertical region is tall (looks like 2 stacked cards
  // bridged by scanner shadow), find the cleanest horizontal valley in its middle 30%..70% and split!
  if (vBands.length === 1 && hBands.length >= 1) {
    const vb = vBands[0];
    const hb = hBands[0];
    const bandH = vb.end - vb.start + 1;
    const bandW = hb.end - hb.start + 1;
    if (bandH > bandW * 0.95) {
      const midStart = vb.start + Math.round(bandH * 0.3);
      const midEnd = vb.start + Math.round(bandH * 0.7);
      let bestY = Math.round((vb.start + vb.end) / 2);
      let minInk = Number.MAX_SAFE_INTEGER;
      for (let y = midStart; y <= midEnd; y++) {
        if (rowCounts[y] < minInk) {
          minInk = rowCounts[y];
          bestY = y;
        }
      }
      const topUrl = sliceRegionWithTightBounds(pageCanvas, 0, vb.start, w - 1, bestY);
      const botUrl = sliceRegionWithTightBounds(pageCanvas, 0, bestY + 1, w - 1, vb.end);
      if (topUrl && botUrl) return [topUrl, botUrl];
    }
  }

  // 4. Single card on this page
  const single = sliceRegionWithTightBounds(pageCanvas, 0, 0, w - 1, h - 1);
  return single ? [single] : [pageCanvas.toDataURL("image/png")];
}

export async function extractNidSetsFromPdf(
  file: File
): Promise<ExtractedPdfNidSet[]> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url
    ).toString();
  }

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

  const allCardRawUrls: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 2.5 });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    const extractedFromPage = splitCardsFromPageCanvas(canvas);
    allCardRawUrls.push(...extractedFromPage);
  }

  // Pair extracted cards into Front/Back sets (already tightly cropped to exact card borders)
  const sets: ExtractedPdfNidSet[] = [];
  for (let i = 0; i < allCardRawUrls.length; i += 2) {
    const frontUrl = allCardRawUrls[i];
    const backUrl = allCardRawUrls[i + 1] ?? null;

    sets.push({
      frontRawUrl: frontUrl,
      frontCroppedUrl: frontUrl,
      backRawUrl: backUrl,
      backCroppedUrl: backUrl,
    });
  }

  return sets;
}
