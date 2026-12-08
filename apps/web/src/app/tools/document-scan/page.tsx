"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { PDFDocument } from "pdf-lib";
import { Upload, Download, Printer, Wand2 } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

export default function DocumentScanPage() {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [mode, setMode] = useState<"original" | "magic-bw" | "magic-color">(
    "magic-bw"
  );
  const [threshold, setThreshold] = useState(145);
  const [contrast, setContrast] = useState(130);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImageSrc(url);
    };
    img.src = url;
  };

  const processCanvas = useCallback(() => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;

    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.filter =
      mode === "magic-color" ? `contrast(${contrast}%) brightness(108%)` : "none";
    ctx.drawImage(img, 0, 0);
    ctx.filter = "none";

    if (mode === "magic-bw") {
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const gray =
          0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        const v = gray > threshold ? 255 : Math.max(0, gray * 0.65);
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
      }
      ctx.putImageData(imageData, 0, 0);
    }
  }, [mode, threshold, contrast]);

  useEffect(() => {
    if (imageSrc) processCanvas();
  }, [imageSrc, processCanvas]);

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = "cleaned-document.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const downloadA4Pdf = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const jpgUrl = canvas.toDataURL("image/jpeg", 0.92);
    const jpgBytes = await fetch(jpgUrl).then((r) => r.arrayBuffer());

    const pdfDoc = await PDFDocument.create();
    const a4W = 595.28;
    const a4H = 841.89;
    const page = pdfDoc.addPage([a4W, a4H]);
    const embedded = await pdfDoc.embedJpg(jpgBytes);

    const margin = 20;
    const maxW = a4W - margin * 2;
    const maxH = a4H - margin * 2;
    const scale = Math.min(maxW / embedded.width, maxH / embedded.height);
    const drawW = embedded.width * scale;
    const drawH = embedded.height * scale;

    page.drawImage(embedded, {
      x: (a4W - drawW) / 2,
      y: (a4H - drawH) / 2,
      width: drawW,
      height: drawH,
    });

    const bytes = await pdfDoc.save();
    const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "document-a4-print.pdf";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ToolShell
      title="Document Scan & Cleanup"
      bnSubtitle="ঝাপসা ডকুমেন্ট বা প্রত্যয়নপত্র পরিষ্কার ও A4 প্রিন্ট-রেডি করুন"
      badge="Free • Magic Filter"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 p-6 text-center hover:border-emerald-400">
            <Upload className="h-6 w-6 text-emerald-600" />
            <span className="mt-2 text-sm font-semibold text-slate-800">
              {imageSrc ? "Change Document" : "Upload Document Photo"}
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={handleUpload}
              className="hidden"
            />
          </label>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Scan Mode
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[
                { id: "magic-bw", label: "Magic B&W" },
                { id: "magic-color", label: "Magic Color" },
                { id: "original", label: "Original" },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id as typeof mode)}
                  className={`rounded-xl border px-2 py-2 text-xs font-semibold ${
                    mode === m.id
                      ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {mode === "magic-bw" && (
            <div>
              <label className="flex items-center justify-between text-xs font-medium text-slate-600">
                <span className="flex items-center gap-1">
                  <Wand2 className="h-3.5 w-3.5 text-emerald-600" /> Clean
                  Threshold
                </span>
                <span>{threshold}</span>
              </label>
              <input
                type="range"
                min={80}
                max={210}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="mt-1 w-full accent-emerald-600"
              />
            </div>
          )}

          {mode === "magic-color" && (
            <div>
              <label className="text-xs font-medium text-slate-600">
                Contrast ({contrast}%)
              </label>
              <input
                type="range"
                min={90}
                max={180}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="mt-1 w-full accent-emerald-600"
              />
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-2">
            <button
              disabled={!imageSrc}
              onClick={downloadA4Pdf}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              <Printer className="h-4 w-4" />
              Download A4 Print PDF
            </button>
            <button
              disabled={!imageSrc}
              onClick={downloadPng}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Download PNG
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
          <h2 className="mb-4 text-sm font-bold text-slate-800">
            Cleaned Document Preview
          </h2>
          {!imageSrc ? (
            <div className="flex h-96 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-400">
              Upload a scanned document or mobile photo to clean it up
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              className="max-h-[540px] w-full rounded-lg border border-slate-200 object-contain shadow-sm"
            />
          )}
        </div>
      </div>
    </ToolShell>
  );
}
