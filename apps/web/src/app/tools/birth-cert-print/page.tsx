"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { PDFDocument } from "pdf-lib";
import { Upload, Printer, Download, FileText, Crop, RotateCw } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";
import { autoCropDocumentImage } from "@/lib/docAutoCrop";

type LayoutMode = "a4-full" | "a4-2up" | "smart-card" | "card-4up";

const DPI = 300;
const MM_TO_PX = DPI / 25.4;
const A4_W_PX = Math.round(210 * MM_TO_PX);
const A4_H_PX = Math.round(297 * MM_TO_PX);

export default function BirthCertPrintPage() {
  const [rawUrl, setRawUrl] = useState<string | null>(null);
  const [croppedUrl, setCroppedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [layout, setLayout] = useState<LayoutMode>("a4-full");
  const [filterMode, setFilterMode] = useState<"original" | "crisp" | "bw">("crisp");
  const [rotation, setRotation] = useState(0);
  const [printUrl, setPrintUrl] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const renderPdfFirstPage = async (file: File): Promise<string> => {
    const pdfjs = await import("pdfjs-dist");
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url
      ).toString();
    }
    const buf = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: buf }).promise;
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 2.5 });
    const c = document.createElement("canvas");
    c.width = Math.round(viewport.width);
    c.height = Math.round(viewport.height);
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: ctx, viewport, canvas: c }).promise;
    }
    return c.toDataURL("image/png");
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setLoading(true);
    setRotation(0);
    try {
      const isPdf =
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");
      const url = isPdf
        ? await renderPdfFirstPage(file)
        : URL.createObjectURL(file);
      setRawUrl(url);
      const res = await autoCropDocumentImage(url);
      setCroppedUrl(res.croppedUrl);
    } finally {
      setLoading(false);
    }
  };

  const buildSheetCanvas = useCallback(async (): Promise<HTMLCanvasElement | null> => {
    if (!croppedUrl) return null;
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        // First prepare rotated + filtered source card
        const isSwapped = rotation % 180 !== 0;
        const srcC = document.createElement("canvas");
        srcC.width = isSwapped ? img.naturalHeight : img.naturalWidth;
        srcC.height = isSwapped ? img.naturalWidth : img.naturalHeight;
        const sCtx = srcC.getContext("2d");
        if (!sCtx) return resolve(null);

        sCtx.fillStyle = "#ffffff";
        sCtx.fillRect(0, 0, srcC.width, srcC.height);
        sCtx.save();
        if (filterMode === "crisp") {
          sCtx.filter = "contrast(118%) brightness(104%) saturate(108%)";
        } else if (filterMode === "bw") {
          sCtx.filter = "grayscale(100%) contrast(155%) brightness(110%)";
        }
        sCtx.translate(srcC.width / 2, srcC.height / 2);
        sCtx.rotate((rotation * Math.PI) / 180);
        sCtx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
        sCtx.restore();

        const sheet = document.createElement("canvas");
        sheet.width = A4_W_PX;
        sheet.height = A4_H_PX;
        const ctx = sheet.getContext("2d");
        if (!ctx) return resolve(null);

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, A4_W_PX, A4_H_PX);

        const drawFit = (bx: number, by: number, bw: number, bh: number, border = false) => {
          const scale = Math.min(bw / srcC.width, bh / srcC.height);
          const dw = srcC.width * scale;
          const dh = srcC.height * scale;
          const dx = bx + (bw - dw) / 2;
          const dy = by + (bh - dh) / 2;
          ctx.drawImage(srcC, dx, dy, dw, dh);
          if (border) {
            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 2;
            ctx.strokeRect(dx, dy, dw, dh);
          }
        };

        const margin = Math.round(12 * MM_TO_PX);
        if (layout === "a4-full") {
          drawFit(margin, margin, A4_W_PX - margin * 2, A4_H_PX - margin * 2);
        } else if (layout === "a4-2up") {
          const gap = Math.round(10 * MM_TO_PX);
          const slotH = (A4_H_PX - margin * 2 - gap) / 2;
          drawFit(margin, margin, A4_W_PX - margin * 2, slotH, true);
          drawFit(margin, margin + slotH + gap, A4_W_PX - margin * 2, slotH, true);
        } else if (layout === "smart-card") {
          const cw = Math.round(85.6 * MM_TO_PX);
          const ch = Math.round(54 * MM_TO_PX);
          drawFit((A4_W_PX - cw) / 2, margin * 2, cw, ch, true);
        } else {
          // 4-up pocket cards (2x2)
          const cw = Math.round(85.6 * MM_TO_PX);
          const ch = Math.round(54 * MM_TO_PX);
          const gap = Math.round(10 * MM_TO_PX);
          const startX = (A4_W_PX - (cw * 2 + gap)) / 2;
          for (let r = 0; r < 2; r++) {
            for (let c = 0; c < 2; c++) {
              drawFit(
                startX + c * (cw + gap),
                margin * 2 + r * (ch + gap),
                cw,
                ch,
                true
              );
            }
          }
        }

        resolve(sheet);
      };
      img.onerror = () => resolve(null);
      img.src = croppedUrl;
    });
  }, [croppedUrl, layout, filterMode, rotation]);

  useEffect(() => {
    let active = true;
    const render = async () => {
      const sheet = await buildSheetCanvas();
      if (!active || !sheet || !previewCanvasRef.current) return;
      const pCanvas = previewCanvasRef.current;
      pCanvas.width = sheet.width;
      pCanvas.height = sheet.height;
      const pCtx = pCanvas.getContext("2d");
      pCtx?.drawImage(sheet, 0, 0);
    };
    if (croppedUrl) void render();
    return () => {
      active = false;
    };
  }, [croppedUrl, buildSheetCanvas]);

  const downloadPdf = async () => {
    const sheet = await buildSheetCanvas();
    if (!sheet) return;
    const jpgUrl = sheet.toDataURL("image/jpeg", 0.94);
    const jpgBytes = await fetch(jpgUrl).then((r) => r.arrayBuffer());
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]);
    const embedded = await pdfDoc.embedJpg(jpgBytes);
    page.drawImage(embedded, { x: 0, y: 0, width: 595.28, height: 841.89 });
    const bytes = await pdfDoc.save();
    const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `birth-cert-${layout}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadPng = async () => {
    const sheet = await buildSheetCanvas();
    if (!sheet) return;
    const link = document.createElement("a");
    link.download = `birth-cert-${layout}.png`;
    link.href = sheet.toDataURL("image/png");
    link.click();
  };

  const handlePrint = async () => {
    const sheet = await buildSheetCanvas();
    if (!sheet) return;
    setPrintUrl(sheet.toDataURL("image/png"));
    setTimeout(() => window.print(), 150);
  };

  return (
    <ToolShell
      title="জন্মনিবন্ধন (BRIS), e-TIN ও ভ্যাকসিন কার্ড প্রিন্ট রেডি"
      bnSubtitle="অনলাইন জন্মনিবন্ধন PDF, e-TIN বা সুরক্ষা ভ্যাকসিন কার্ড আপলোড করে অটো-ক্রপ ও A4 / স্মার্ট-কার্ড সাইজে প্রিন্ট করুন"
      badge="Unique • PDF + Smart Card"
    >
      <div className="no-print grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-5 text-center hover:border-emerald-500 dark:border-emerald-700 dark:bg-emerald-950/30">
            <Upload className="h-6 w-6 text-emerald-600" />
            <span className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-100">
              {loading
                ? "PDF/ছবি প্রসেস হচ্ছে..."
                : "জন্মনিবন্ধন / e-TIN / ভ্যাকসিন PDF বা ছবি দিন"}
            </span>
            <span className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              আপলোড করলেই অটো-ক্রপ ও প্রিন্ট সাইজ হবে
            </span>
            <input
              type="file"
              accept="image/*,application/pdf,.pdf"
              onChange={handleUpload}
              className="hidden"
            />
          </label>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              প্রিন্ট লেআউট নির্বাচন করুন
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(
                [
                  { id: "a4-full", label: "A4 ফুল পেজ" },
                  { id: "a4-2up", label: "১ পেজে ২ কপি" },
                  { id: "smart-card", label: "স্মার্ট কার্ড (১টি)" },
                  { id: "card-4up", label: "পকেট কার্ড (৪টি)" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLayout(item.id)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                    layout === item.id
                      ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              কালার / ক্লিন মোড
            </label>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "crisp", label: "Crisp Color" },
                  { id: "bw", label: "সাদাকালো" },
                  { id: "original", label: "Original" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setFilterMode(m.id)}
                  className={`rounded-lg border py-1.5 text-xs font-bold ${
                    filterMode === m.id
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!rawUrl}
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
            >
              <RotateCw className="h-3.5 w-3.5" /> ৯০° ঘোরান
            </button>
            <button
              type="button"
              disabled={!rawUrl}
              onClick={() => rawUrl && setCroppedUrl(rawUrl)}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
            >
              <Crop className="h-3.5 w-3.5" /> ফুল অরিজিনাল
            </button>
          </div>

          <div className="space-y-2 pt-2">
            <button
              type="button"
              disabled={!croppedUrl}
              onClick={handlePrint}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow hover:bg-emerald-700 disabled:opacity-50"
            >
              <Printer className="h-4 w-4" /> সরাসরি প্রিন্ট করুন
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!croppedUrl}
                onClick={downloadPdf}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5" /> A4 PDF
              </button>
              <button
                type="button"
                disabled={!croppedUrl}
                onClick={downloadPng}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
              >
                <Download className="h-3.5 w-3.5" /> PNG
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
          <h2 className="mb-4 text-sm font-extrabold text-slate-800 dark:text-slate-100">
            A4 প্রিন্ট প্রিভিউ
          </h2>
          {!croppedUrl ? (
            <div className="flex h-96 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-400 dark:border-slate-700 dark:bg-slate-950">
              জন্মনিবন্ধন, e-TIN বা ভ্যাকসিন কার্ড আপলোড করলে এখানে A4 প্রিভিউ দেখাবে
            </div>
          ) : (
            <canvas
              ref={previewCanvasRef}
              className="mx-auto max-h-[600px] w-auto rounded-lg border border-slate-200 bg-white shadow"
            />
          )}
        </div>
      </div>

      {printUrl && (
        <div className="hidden print:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={printUrl} alt="Print Sheet" className="h-auto w-full object-contain" />
        </div>
      )}
    </ToolShell>
  );
}
