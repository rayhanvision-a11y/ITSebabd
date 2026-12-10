/**
 * Client-side NID PDF extractor using pdfjs-dist.
 * Renders PDF pages at high resolution (2.5x), detects whether a page contains:
 *  - 2 vertically stacked NID sides (Front on top, Back on bottom — e.g. scanned A4 PDF)
 *  - 2 side-by-side NID sides (Front left, Back right — e.g. EC online NID PDF)
 *  - 1 card per page (e.g. 2-page PDF with Page 1 = Front, Page 2 = Back)
 * Slices each card cleanly and runs `autoCropNidImage` so both Front & Back
 * are immediately sized to standard 85.6 × 54 mm print-ready format.
 */

import { autoCropNidImage } from "./nidAutoCrop";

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
      if (lum < 235) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return null;

  // Add small 2% white margin around detected ink box so nidAutoCrop's white-border detector works cleanly
  const boxW = maxX - minX + 1;
  const boxH = maxY - minY + 1;
  const padX = Math.max(8, Math.round(boxW * 0.03));
  const padY = Math.max(8, Math.round(boxH * 0.03));

  const out = document.createElement("canvas");
  out.width = boxW + padX * 2;
  out.height = boxH + padY * 2;
  const oCtx = out.getContext("2d");
  if (!oCtx) return null;

  oCtx.fillStyle = "#ffffff";
  oCtx.fillRect(0, 0, out.width, out.height);
  oCtx.drawImage(
    srcCanvas,
    rx0 + minX,
    ry0 + minY,
    boxW,
    boxH,
    padX,
    padY,
    boxW,
    boxH
  );

  return out.toDataURL("image/png");
}

function splitCardsFromPageCanvas(pageCanvas: HTMLCanvasElement): string[] {
  const w = pageCanvas.width;
  const h = pageCanvas.height;
  const ctx = pageCanvas.getContext("2d");
  if (!ctx) return [];

  const { data } = ctx.getImageData(0, 0, w, h);

  // Row ink density projection
  const rowCounts = new Int32Array(h);
  const colCounts = new Int32Array(w);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum < 232) {
        rowCounts[y]++;
        colCounts[x]++;
      }
    }
  }

  // 1. Check vertically stacked cards (e.g. Front on top, Back on bottom of A4 page)
  const vBands = findInkBands(
    rowCounts,
    Math.max(10, Math.round(w * 0.04)),
    Math.round(h * 0.1),
    Math.round(h * 0.03)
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
    Math.max(10, Math.round(h * 0.04)),
    Math.round(w * 0.18),
    Math.round(w * 0.025)
  );

  if (hBands.length >= 2) {
    const urls: string[] = [];
    for (const band of hBands) {
      const u = sliceRegionWithTightBounds(pageCanvas, band.start, 0, band.end, h - 1);
      if (u) urls.push(u);
    }
    if (urls.length >= 2) return urls;
  }

  // 3. Single card on this page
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

  // Pair extracted cards into Front/Back sets and auto-crop each card
  const sets: ExtractedPdfNidSet[] = [];
  for (let i = 0; i < allCardRawUrls.length; i += 2) {
    const frontRaw = allCardRawUrls[i];
    const backRaw = allCardRawUrls[i + 1] ?? null;

    const frontCropped = (await autoCropNidImage(frontRaw)).croppedUrl;
    const backCropped = backRaw
      ? (await autoCropNidImage(backRaw)).croppedUrl
      : null;

    sets.push({
      frontRawUrl: frontRaw,
      frontCroppedUrl: frontCropped,
      backRawUrl: backRaw,
      backCroppedUrl: backCropped,
    });
  }

  return sets;
}
