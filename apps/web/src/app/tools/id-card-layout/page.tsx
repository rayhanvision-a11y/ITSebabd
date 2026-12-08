"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { PDFDocument } from "pdf-lib";
import {
  CreditCard,
  Undo2,
  Redo2,
  RotateCw,
  Hand,
  Printer,
  Download,
  FileText,
  Trash2,
  Plus,
  Crop,
  Sparkles,
  Maximize2,
  RotateCcw,
  ArrowLeftRight,
  ZoomIn,
  ZoomOut,
  ImagePlus,
  ArrowLeft,
  Wand2,
} from "lucide-react";
import { NidCropModal } from "@/components/NidCropModal";
import { autoCropNidImage } from "@/lib/nidAutoCrop";

interface SideConfig {
  rawUrl: string;
  croppedUrl: string;
  rotation: number;
  saturation: number; // -100..100
  levels: number; // -100..100
  textDeepen: number; // 0..100
  cleaned: boolean;
  upscaled: boolean;
}

interface NidSet {
  id: string;
  front: SideConfig | null;
  back: SideConfig | null;
}

const DEFAULT_SIDE = (url: string): SideConfig => ({
  rawUrl: url,
  croppedUrl: url,
  rotation: 0,
  saturation: 0,
  levels: 0,
  textDeepen: 0,
  cleaned: false,
  upscaled: false,
});

const DPI = 300;
const MM_TO_PX = DPI / 25.4;
const CARD_W_MM = 85.6;
const CARD_H_MM = 54;

const PAPER_SIZES = [
  { id: "a4", label: "A4 (210×297 mm)", wMm: 210, hMm: 297 },
  { id: "letter", label: "Letter (216×279 mm)", wMm: 216, hMm: 279 },
  { id: "4r", label: "4R (102×152 mm)", wMm: 102, hMm: 152 },
] as const;

function renderProcessedSideToCanvas(
  side: SideConfig,
  canvas: HTMLCanvasElement
): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const targetW = Math.round(CARD_W_MM * MM_TO_PX);
      const targetH = Math.round(CARD_H_MM * MM_TO_PX);
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve();

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, targetW, targetH);

      const sat = 100 + side.saturation;
      const bright = 100 + side.levels * 0.4 + (side.cleaned ? 8 : 0);
      const cont =
        100 +
        Math.max(0, side.levels) * 0.45 +
        (side.cleaned ? 14 : 0) +
        (side.upscaled ? 10 : 0);

      ctx.save();
      ctx.filter = `saturate(${sat}%) brightness(${bright}%) contrast(${cont}%)`;
      ctx.translate(targetW / 2, targetH / 2);
      ctx.rotate((side.rotation * Math.PI) / 180);
      const isSwapped = side.rotation % 180 !== 0;
      const dw = isSwapped ? targetH : targetW;
      const dh = isSwapped ? targetW : targetH;
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();

      if (side.textDeepen > 0 || side.cleaned) {
        const imgData = ctx.getImageData(0, 0, targetW, targetH);
        const d = imgData.data;
        const deepenFactor = side.textDeepen / 100;
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (side.textDeepen > 0 && lum < 145) {
            const mult = Math.max(0.2, 1 - deepenFactor * 0.65);
            d[i] = d[i] * mult;
            d[i + 1] = d[i + 1] * mult;
            d[i + 2] = d[i + 2] * mult;
          }
          if (side.cleaned && lum > 215) {
            d[i] = Math.min(255, d[i] + 18);
            d[i + 1] = Math.min(255, d[i + 1] + 18);
            d[i + 2] = Math.min(255, d[i + 2] + 18);
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }
      resolve();
    };
    img.src = side.croppedUrl;
  });
}

function SideCanvasPreview({
  side,
  label,
}: {
  side: SideConfig;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (canvasRef.current) {
      renderProcessedSideToCanvas(side, canvasRef.current);
    }
  }, [side]);

  return (
    <div className="relative overflow-hidden rounded-lg border border-emerald-500/40 bg-white shadow">
      <canvas
        ref={canvasRef}
        aria-label={label}
        className="block h-auto w-full object-contain"
      />
    </div>
  );
}

export default function NidPrintReadyPage() {
  const [sets, setSets] = useState<NidSet[]>([
    { id: "set-1", front: null, back: null },
  ]);
  const [activeSetIdx, setActiveSetIdx] = useState(0);
  const [targetSide, setTargetSide] = useState<"both" | "front" | "back">(
    "both"
  );
  const [paperId, setPaperId] = useState<"a4" | "letter" | "4r">("a4");
  const [printLayout, setPrintLayout] = useState<"side-by-side" | "stacked">(
    "side-by-side"
  );
  const [zoom, setZoom] = useState(100);
  const [printPreviewUrl, setPrintPreviewUrl] = useState<string | null>(null);
  const [cropModal, setCropModal] = useState<{
    side: "front" | "back";
    url: string;
  } | null>(null);

  const frontInputRef = useRef<HTMLInputElement | null>(null);
  const backInputRef = useRef<HTMLInputElement | null>(null);
  const addSetInputRef = useRef<HTMLInputElement | null>(null);

  const activeSet = sets[activeSetIdx] ?? sets[0];

  const handleUploadSide = async (
    e: React.ChangeEvent<HTMLInputElement>,
    side: "front" | "back"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const rawUrl = URL.createObjectURL(file);
    e.target.value = "";
    const { croppedUrl } = await autoCropNidImage(rawUrl);
    setSets((prev) =>
      prev.map((s, idx) =>
        idx === activeSetIdx
          ? { ...s, [side]: { ...DEFAULT_SIDE(rawUrl), croppedUrl } }
          : s
      )
    );
  };

  const handleAddNewSet = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const rawUrl = URL.createObjectURL(file);
    e.target.value = "";
    const { croppedUrl } = await autoCropNidImage(rawUrl);
    const newSet: NidSet = {
      id: `set-${sets.length + 1}`,
      front: { ...DEFAULT_SIDE(rawUrl), croppedUrl },
      back: null,
    };
    setSets((prev) => [...prev, newSet]);
    setActiveSetIdx(sets.length);
  };

  const runAutoCropSelected = async () => {
    const current = sets[activeSetIdx];
    if (!current) return;
    const nextFront =
      (targetSide === "both" || targetSide === "front") && current.front
        ? {
            ...current.front,
            croppedUrl: (await autoCropNidImage(current.front.rawUrl))
              .croppedUrl,
          }
        : current.front;
    const nextBack =
      (targetSide === "both" || targetSide === "back") && current.back
        ? {
            ...current.back,
            croppedUrl: (await autoCropNidImage(current.back.rawUrl))
              .croppedUrl,
          }
        : current.back;

    setSets((prev) =>
      prev.map((s, idx) =>
        idx === activeSetIdx ? { ...s, front: nextFront, back: nextBack } : s
      )
    );
  };

  const updateTargetSides = useCallback(
    (updater: (prev: SideConfig) => SideConfig) => {
      setSets((prev) =>
        prev.map((s, idx) => {
          if (idx !== activeSetIdx) return s;
          const next = { ...s };
          if ((targetSide === "both" || targetSide === "front") && next.front) {
            next.front = updater(next.front);
          }
          if ((targetSide === "both" || targetSide === "back") && next.back) {
            next.back = updater(next.back);
          }
          return next;
        })
      );
    },
    [activeSetIdx, targetSide]
  );

  const swapFrontBack = () => {
    setSets((prev) =>
      prev.map((s, idx) =>
        idx === activeSetIdx ? { ...s, front: s.back, back: s.front } : s
      )
    );
  };

  const resetSelectedSides = () => {
    updateTargetSides((side) => ({
      ...side,
      rotation: 0,
      saturation: 0,
      levels: 0,
      textDeepen: 0,
      cleaned: false,
      upscaled: false,
      croppedUrl: side.rawUrl,
    }));
  };

  const clearAllSets = () => {
    setSets([{ id: "set-1", front: null, back: null }]);
    setActiveSetIdx(0);
  };

  const activeReferenceSide: SideConfig | null =
    targetSide === "back"
      ? activeSet?.back ?? activeSet?.front ?? null
      : activeSet?.front ?? activeSet?.back ?? null;

  const paper = PAPER_SIZES.find((p) => p.id === paperId) ?? PAPER_SIZES[0];

  const buildPrintSheetCanvas = async (): Promise<HTMLCanvasElement> => {
    const sheet = document.createElement("canvas");
    const sw = Math.round(paper.wMm * MM_TO_PX);
    const sh = Math.round(paper.hMm * MM_TO_PX);
    sheet.width = sw;
    sheet.height = sh;
    const ctx = sheet.getContext("2d");
    if (!ctx) return sheet;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, sw, sh);

    const cw = Math.round(CARD_W_MM * MM_TO_PX);
    const ch = Math.round(CARD_H_MM * MM_TO_PX);
    const gapX = Math.round(8 * MM_TO_PX);
    const gapY = Math.round(8 * MM_TO_PX);
    const topMargin = Math.round(14 * MM_TO_PX);

    const tempCanvas = document.createElement("canvas");
    let cursorY = topMargin;

    for (let i = 0; i < sets.length; i++) {
      const s = sets[i];
      if (printLayout === "side-by-side" && sw >= cw * 2 + gapX + 40) {
        if (cursorY + ch > sh - topMargin) break;
        const startX = Math.round((sw - (cw * 2 + gapX)) / 2);
        if (s.front) {
          await renderProcessedSideToCanvas(s.front, tempCanvas);
          ctx.drawImage(tempCanvas, startX, cursorY, cw, ch);
        }
        if (s.back) {
          await renderProcessedSideToCanvas(s.back, tempCanvas);
          ctx.drawImage(tempCanvas, startX + cw + gapX, cursorY, cw, ch);
        }
        cursorY += ch + gapY;
      } else {
        const startX = Math.round((sw - cw) / 2);
        if (s.front && cursorY + ch <= sh - topMargin) {
          await renderProcessedSideToCanvas(s.front, tempCanvas);
          ctx.drawImage(tempCanvas, startX, cursorY, cw, ch);
          cursorY += ch + gapY;
        }
        if (s.back && cursorY + ch <= sh - topMargin) {
          await renderProcessedSideToCanvas(s.back, tempCanvas);
          ctx.drawImage(tempCanvas, startX, cursorY, cw, ch);
          cursorY += ch + gapY;
        }
      }
    }

    return sheet;
  };

  const downloadCardsPng = async () => {
    const cw = Math.round(CARD_W_MM * MM_TO_PX);
    const ch = Math.round(CARD_H_MM * MM_TO_PX);
    const gap = 24;
    const hasFront = Boolean(activeSet?.front);
    const hasBack = Boolean(activeSet?.back);
    if (!hasFront && !hasBack) return;

    const out = document.createElement("canvas");
    const count = (hasFront ? 1 : 0) + (hasBack ? 1 : 0);

    if (printLayout === "side-by-side") {
      out.width = cw * count + (count > 1 ? gap : 0);
      out.height = ch;
    } else {
      out.width = cw;
      out.height = ch * count + (count > 1 ? gap : 0);
    }

    const ctx = out.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);

    const temp = document.createElement("canvas");
    let offset = 0;
    if (activeSet?.front) {
      await renderProcessedSideToCanvas(activeSet.front, temp);
      ctx.drawImage(temp, 0, 0, cw, ch);
      offset = printLayout === "side-by-side" ? cw + gap : ch + gap;
    }
    if (activeSet?.back) {
      await renderProcessedSideToCanvas(activeSet.back, temp);
      if (printLayout === "side-by-side") {
        ctx.drawImage(temp, offset, 0, cw, ch);
      } else {
        ctx.drawImage(temp, 0, offset, cw, ch);
      }
    }

    const link = document.createElement("a");
    link.download = `nid-card-${activeSet?.id ?? "export"}.png`;
    link.href = out.toDataURL("image/png");
    link.click();
  };

  const downloadSheetPdf = async () => {
    const sheet = await buildPrintSheetCanvas();
    const jpgUrl = sheet.toDataURL("image/jpeg", 0.95);
    const jpgBytes = await fetch(jpgUrl).then((r) => r.arrayBuffer());

    const pdfDoc = await PDFDocument.create();
    const ptW = paper.wMm * 2.83465;
    const ptH = paper.hMm * 2.83465;
    const page = pdfDoc.addPage([ptW, ptH]);
    const embedded = await pdfDoc.embedJpg(jpgBytes);
    page.drawImage(embedded, { x: 0, y: 0, width: ptW, height: ptH });

    const bytes = await pdfDoc.save();
    const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nid-print-${paper.id}-${printLayout}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDirectPrint = async () => {
    const sheet = await buildPrintSheetCanvas();
    const url = sheet.toDataURL("image/png");
    setPrintPreviewUrl(url);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0b1120] p-3 text-slate-100 sm:p-5 print:bg-white print:p-0">
      {/* Top Green Header Bar */}
      <div className="no-print mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-emerald-900 via-emerald-600 to-emerald-500 px-4 py-3 shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/20 text-white transition hover:bg-black/35"
            title="Back to All Tools"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-700 shadow">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold leading-tight text-white sm:text-lg">
              NID Print Ready
            </h1>
            <p className="text-xs text-emerald-100">
              Old &amp; Smart NID Print Ready
            </p>
          </div>
        </div>

        {/* Center Quick Tools */}
        <div className="flex items-center gap-1.5 rounded-xl bg-black/25 p-1.5 backdrop-blur">
          <button
            onClick={resetSelectedSides}
            className="rounded-lg p-2 text-emerald-100 transition hover:bg-white/15 hover:text-white"
            title="Undo / Reset"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            disabled
            className="rounded-lg p-2 text-emerald-200/40"
            title="Redo"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            onClick={() =>
              updateTargetSides((s) => ({
                ...s,
                rotation: (s.rotation + 90) % 360,
              }))
            }
            className="rounded-lg bg-slate-900/70 p-2 text-white transition hover:bg-slate-900"
            title="Rotate 90°"
          >
            <RotateCw className="h-4 w-4" />
          </button>
          <button
            className="rounded-lg bg-slate-900/70 p-2 text-white"
            title="Pan / View Mode"
          >
            <Hand className="h-4 w-4" />
          </button>
        </div>

        {/* Right Export Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleDirectPrint}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white shadow transition hover:bg-indigo-600"
            title="Print Directly"
          >
            <Printer className="h-4 w-4" />
          </button>
          <button
            onClick={downloadCardsPng}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900/80 text-white shadow transition hover:bg-slate-900"
            title="Download NID Card PNG"
          >
            <Download className="h-4 w-4" />
          </button>
          <button
            onClick={downloadSheetPdf}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-bold text-white shadow transition hover:bg-emerald-800"
            title="Download A4 Print PDF"
          >
            <FileText className="h-4 w-4" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* Main 3-Column Dark Studio Workspace */}
      <div className="no-print mx-auto mt-4 grid max-w-[1440px] gap-4 lg:grid-cols-12">
        {/* Left Sidebar: NID কার্ডসমূহ */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#111827] p-4 lg:col-span-3">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-200">
                NID কার্ডসমূহ
              </h2>
              <button
                onClick={clearAllSets}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-400 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3 w-3" />
                সব মুছুন
              </button>
            </div>

            <div className="space-y-3">
              {sets.map((s, idx) => (
                <div
                  key={s.id}
                  onClick={() => setActiveSetIdx(idx)}
                  className={`cursor-pointer rounded-xl border p-2.5 transition ${
                    idx === activeSetIdx
                      ? "border-emerald-500 bg-emerald-500/10"
                      : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                      সেট {idx + 1} - ফ্রন্ট/ব্যাক
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex h-14 items-center justify-center overflow-hidden rounded border border-slate-700 bg-slate-950 text-[10px] text-slate-500">
                      {s.front ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={s.front.croppedUrl}
                          alt="Front thumb"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        "ফ্রন্ট খালি"
                      )}
                    </div>
                    <div className="flex h-14 items-center justify-center overflow-hidden rounded border border-slate-700 bg-slate-950 text-[10px] text-slate-500">
                      {s.back ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={s.back.croppedUrl}
                          alt="Back thumb"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        "ব্যাক খালি"
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => addSetInputRef.current?.click()}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 py-3 text-sm font-bold text-white shadow-lg transition hover:from-emerald-500 hover:to-emerald-400"
          >
            <Plus className="h-4 w-4" />
            NID ছবি যোগ করুন
          </button>
          <input
            ref={addSetInputRef}
            type="file"
            accept="image/*"
            onChange={handleAddNewSet}
            className="hidden"
          />
        </aside>

        {/* Center Canvas Workspace */}
        <section className="flex flex-col items-center justify-between rounded-2xl border border-slate-800 bg-[#0d1322] p-5 lg:col-span-6">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#111827] p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-200">
                সেট {activeSetIdx + 1}
              </span>
              <span className="text-[11px] text-slate-400">
                Standard 85.6 × 54 mm
              </span>
            </div>

            <div
              style={{
                transform: `scale(${zoom / 100})`,
                transformOrigin: "top center",
              }}
              className="space-y-4 transition-transform"
            >
              {/* Front Side */}
              {activeSet?.front ? (
                <div className="group relative">
                  <SideCanvasPreview
                    side={activeSet.front}
                    label="NID Front"
                  />
                  <button
                    onClick={() => frontInputRef.current?.click()}
                    className="absolute right-2 top-2 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 transition group-hover:opacity-100"
                  >
                    Change Front
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => frontInputRef.current?.click()}
                  className="flex h-52 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-500/30 bg-[#0b151c] text-center transition hover:border-emerald-400"
                >
                  <ImagePlus className="h-7 w-7 text-emerald-400" />
                  <p className="mt-2 text-xs font-semibold text-slate-300">
                    ফ্রন্ট সাইড খালি
                  </p>
                  <span className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-1.5 text-xs font-bold text-emerald-300">
                    + ফ্রন্ট আপলোড করুন
                  </span>
                </div>
              )}

              {/* Back Side */}
              {activeSet?.back ? (
                <div className="group relative">
                  <SideCanvasPreview side={activeSet.back} label="NID Back" />
                  <button
                    onClick={() => backInputRef.current?.click()}
                    className="absolute right-2 top-2 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 transition group-hover:opacity-100"
                  >
                    Change Back
                  </button>
                </div>
              ) : (
                <div className="flex h-52 flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-500/30 bg-[#0b151c] p-4 text-center">
                  <ImagePlus className="h-6 w-6 text-slate-500" />
                  <p className="mt-2 text-xs font-medium text-slate-400">
                    ব্যাক সাইড খালি
                  </p>
                  <div className="mt-3 flex flex-col gap-2">
                    <button
                      onClick={swapFrontBack}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      সুইচ করুন
                    </button>
                    <button
                      onClick={() => backInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                    >
                      + ব্যাক আপলোড করুন
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <input
            ref={frontInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => handleUploadSide(e, "front")}
            className="hidden"
          />
          <input
            ref={backInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => handleUploadSide(e, "back")}
            className="hidden"
          />

          {/* Bottom Zoom Bar */}
          <div className="mt-5 inline-flex items-center gap-3 rounded-xl border border-slate-800 bg-[#111827] px-3 py-1.5 text-xs font-semibold text-slate-300">
            <button
              onClick={() => setZoom((z) => Math.max(60, z - 10))}
              className="rounded p-1 hover:bg-slate-800"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="w-10 text-center">{zoom}%</span>
            <button
              onClick={() => setZoom((z) => Math.min(140, z + 10))}
              className="rounded p-1 hover:bg-slate-800"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Right Inspector Panel */}
        <aside className="space-y-4 rounded-2xl border border-slate-800 bg-[#111827] p-4 lg:col-span-3">
          {/* Manual & Auto Crop */}
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-300">ক্রপ ও অটো-ডিটেক্ট</h3>
              <button
                onClick={runAutoCropSelected}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30"
              >
                <Wand2 className="h-3 w-3" />
                অটো ক্রপ
              </button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                disabled={!activeSet?.front}
                onClick={() =>
                  activeSet?.front &&
                  setCropModal({ side: "front", url: activeSet.front.rawUrl })
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 py-2.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-40"
              >
                <Crop className="h-3.5 w-3.5" />
                ফ্রন্ট ক্রপ
              </button>
              <button
                disabled={!activeSet?.back}
                onClick={() =>
                  activeSet?.back &&
                  setCropModal({ side: "back", url: activeSet.back.rawUrl })
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-40"
              >
                <Crop className="h-3.5 w-3.5" />
                ব্যাক ক্রপ
              </button>
            </div>
          </div>

          {/* Target Side */}
          <div>
            <h3 className="text-xs font-bold text-slate-300">
              কোন পাশে বদলাবেন
            </h3>
            <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1">
              {[
                { id: "both", label: "দুই পাশ" },
                { id: "front", label: "ফ্রন্ট" },
                { id: "back", label: "ব্যাক" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTargetSide(t.id as typeof targetSide)}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${
                    targetSide === t.id
                      ? "border border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Adjustments */}
          <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">
                এডজাস্টমেন্ট
              </span>
              <span className="text-[11px] text-slate-400">
                {targetSide === "both"
                  ? "উভয় পাশ"
                  : targetSide === "front"
                  ? "ফ্রন্ট"
                  : "ব্যাক"}
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>Saturation:</span>
                <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-slate-200">
                  {activeReferenceSide?.saturation ?? 0}
                </span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={activeReferenceSide?.saturation ?? 0}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  updateTargetSides((s) => ({ ...s, saturation: v }));
                }}
                className="mt-1.5 w-full accent-emerald-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>লেভেলস (সাদা/কালো):</span>
                <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-slate-200">
                  {activeReferenceSide?.levels ?? 0}
                </span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={activeReferenceSide?.levels ?? 0}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  updateTargetSides((s) => ({ ...s, levels: v }));
                }}
                className="mt-1.5 w-full accent-emerald-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>লিখা গাঢ় করা (Text Deepen):</span>
                <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-slate-200">
                  {activeReferenceSide?.textDeepen ?? 0}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={activeReferenceSide?.textDeepen ?? 0}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  updateTargetSides((s) => ({ ...s, textDeepen: v }));
                }}
                className="mt-1.5 w-full accent-emerald-500"
              />
            </div>
          </div>

          {/* Print & Page Settings */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
            <h3 className="text-xs font-bold text-slate-200">
              প্রিন্ট পেজ ও লেআউট
            </h3>
            <div>
              <label className="block text-[11px] text-slate-400">
                পেজ সাইজ (Paper Size)
              </label>
              <select
                value={paperId}
                onChange={(e) =>
                  setPaperId(e.target.value as "a4" | "letter" | "4r")
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-200"
              >
                {PAPER_SIZES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400">
                কার্ড সাজানোর ধরন
              </label>
              <div className="mt-1 grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => setPrintLayout("side-by-side")}
                  className={`rounded-lg border py-1.5 text-xs font-semibold ${
                    printLayout === "side-by-side"
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : "border-slate-700 text-slate-400"
                  }`}
                >
                  পাশাপাশি
                </button>
                <button
                  onClick={() => setPrintLayout("stacked")}
                  className={`rounded-lg border py-1.5 text-xs font-semibold ${
                    printLayout === "stacked"
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : "border-slate-700 text-slate-400"
                  }`}
                >
                  উপরে-নিচে
                </button>
              </div>
            </div>
          </div>

          {/* Clean & Upscale Actions */}
          <div className="space-y-2.5">
            <button
              onClick={() =>
                updateTargetSides((s) => ({ ...s, cleaned: !s.cleaned }))
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 py-3 text-sm font-bold text-white shadow transition hover:from-emerald-500 hover:to-emerald-400"
            >
              <Sparkles className="h-4 w-4" />
              ক্লিন করুন
            </button>

            <p className="text-center text-[11px] font-medium text-amber-400">
              সব কালার কারেকশন শেষে আপস্কেল করুন
            </p>

            <button
              onClick={() =>
                updateTargetSides((s) => ({ ...s, upscaled: !s.upscaled }))
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-700 to-emerald-600 py-3 text-sm font-bold text-white shadow transition hover:from-emerald-600 hover:to-emerald-500"
            >
              <Maximize2 className="h-4 w-4" />
              আপস্কেল
            </button>

            <button
              onClick={resetSelectedSides}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-slate-900 py-2.5 text-xs font-semibold text-emerald-300 hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              নির্বাচিত পাশের সব রিসেট
            </button>
          </div>
        </aside>
      </div>

      {/* Printable Sheet (only visible during window.print()) */}
      {printPreviewUrl && (
        <div className="hidden print:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={printPreviewUrl}
            alt="Print Sheet"
            className="h-auto w-full object-contain"
          />
        </div>
      )}

      {/* Crop Modal */}
      {cropModal && (
        <NidCropModal
          imageUrl={cropModal.url}
          title={
            cropModal.side === "front"
              ? "ফ্রন্ট সাইড ম্যানুয়াল ক্রপ"
              : "ব্যাক সাইড ম্যানুয়াল ক্রপ"
          }
          onClose={() => setCropModal(null)}
          onSave={(croppedUrl) => {
            const side = cropModal.side;
            setSets((prev) =>
              prev.map((s, idx) =>
                idx === activeSetIdx && s[side]
                  ? { ...s, [side]: { ...s[side]!, croppedUrl } }
                  : s
              )
            );
            setCropModal(null);
          }}
        />
      )}
    </div>
  );
}
