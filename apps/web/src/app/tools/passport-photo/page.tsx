"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { PDFDocument } from "pdf-lib";
import { Upload, Download, Printer, RotateCcw } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

const PHOTO_PRESETS = [
  { id: "passport-bd", label: "Passport (35×45 mm)", wMm: 35, hMm: 45 },
  { id: "visa-sq", label: "Visa / Square (50×50 mm)", wMm: 50, hMm: 50 },
  { id: "stamp", label: "Stamp Size (20×25 mm)", wMm: 20, hMm: 25 },
];

const PAPER_SIZES = [
  { id: "a4", label: "A4 (210×297 mm)", wMm: 210, hMm: 297 },
  { id: "4r", label: "4R Photo (102×152 mm)", wMm: 102, hMm: 152 },
];

const DPI = 300;
const MM_TO_PX = DPI / 25.4;

export default function PassportPhotoPage() {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [presetId, setPresetId] = useState("passport-bd");
  const [paperId, setPaperId] = useState("a4");
  const [copies, setCopies] = useState(8);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [addBorder, setAddBorder] = useState(true);

  const singleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sheetCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const preset = PHOTO_PRESETS.find((p) => p.id === presetId) ?? PHOTO_PRESETS[0];
  const paper = PAPER_SIZES.find((p) => p.id === paperId) ?? PAPER_SIZES[0];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImageSrc(url);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
    };
    img.src = url;
  };

  const renderCanvases = useCallback(() => {
    const img = imgRef.current;
    const single = singleCanvasRef.current;
    const sheet = sheetCanvasRef.current;
    if (!img || !single || !sheet) return;

    const pw = Math.round(preset.wMm * MM_TO_PX);
    const ph = Math.round(preset.hMm * MM_TO_PX);
    single.width = pw;
    single.height = ph;

    const sCtx = single.getContext("2d");
    if (!sCtx) return;

    sCtx.fillStyle = "#ffffff";
    sCtx.fillRect(0, 0, pw, ph);
    sCtx.save();
    sCtx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;

    const baseScale = Math.max(pw / img.width, ph / img.height);
    const scale = baseScale * zoom;
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const dx = (pw - drawW) / 2 + offsetX * 3;
    const dy = (ph - drawH) / 2 + offsetY * 3;
    sCtx.drawImage(img, dx, dy, drawW, drawH);
    sCtx.restore();

    if (addBorder) {
      sCtx.strokeStyle = "#cbd5e1";
      sCtx.lineWidth = 4;
      sCtx.strokeRect(2, 2, pw - 4, ph - 4);
    }

    // Render Print Sheet
    const sw = Math.round(paper.wMm * MM_TO_PX);
    const sh = Math.round(paper.hMm * MM_TO_PX);
    sheet.width = sw;
    sheet.height = sh;
    const shCtx = sheet.getContext("2d");
    if (!shCtx) return;

    shCtx.fillStyle = "#ffffff";
    shCtx.fillRect(0, 0, sw, sh);

    const marginPx = Math.round(8 * MM_TO_PX);
    const gapPx = Math.round(4 * MM_TO_PX);
    const cols = Math.max(
      1,
      Math.floor((sw - marginPx * 2 + gapPx) / (pw + gapPx))
    );

    for (let i = 0; i < copies; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = marginPx + col * (pw + gapPx);
      const y = marginPx + row * (ph + gapPx);
      if (y + ph > sh - marginPx) break;
      shCtx.drawImage(single, x, y);
    }
  }, [preset, paper, copies, zoom, offsetX, offsetY, brightness, contrast, addBorder]);

  useEffect(() => {
    if (imageSrc) {
      renderCanvases();
    }
  }, [imageSrc, renderCanvases]);

  const downloadSinglePng = () => {
    const single = singleCanvasRef.current;
    if (!single) return;
    const link = document.createElement("a");
    link.download = `passport-photo-${preset.id}.png`;
    link.href = single.toDataURL("image/png");
    link.click();
  };

  const downloadSheetPdf = async () => {
    const sheet = sheetCanvasRef.current;
    if (!sheet) return;
    const pngDataUrl = sheet.toDataURL("image/jpeg", 0.95);
    const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer());

    const pdfDoc = await PDFDocument.create();
    // 1 mm = 2.83465 pt
    const ptW = paper.wMm * 2.83465;
    const ptH = paper.hMm * 2.83465;
    const page = pdfDoc.addPage([ptW, ptH]);
    const embedded = await pdfDoc.embedJpg(pngBytes);
    page.drawImage(embedded, { x: 0, y: 0, width: ptW, height: ptH });

    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([new Uint8Array(pdfBytes)], {
      type: "application/pdf",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `passport-sheet-${paper.id}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ToolShell
      title="Passport Photo Maker"
      bnSubtitle="পাসপোর্ট সাইজ ছবি তৈরি ও A4/4R প্রিন্ট লেআউট"
      badge="Free • Client-Side"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 px-4 py-6 text-center transition hover:border-indigo-400">
            <Upload className="h-7 w-7 text-indigo-600" />
            <span className="mt-2 text-sm font-semibold text-slate-800">
              {imageSrc ? "Change Photo" : "Upload Photo (JPG / PNG)"}
            </span>
            <span className="mt-0.5 text-xs text-slate-500">
              আপনার ছবি সিলেক্ট করুন
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Photo Size Preset
              </label>
              <select
                value={presetId}
                onChange={(e) => setPresetId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {PHOTO_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Paper Size
                </label>
                <select
                  value={paperId}
                  onChange={(e) => setPaperId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {PAPER_SIZES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Copies
                </label>
                <select
                  value={copies}
                  onChange={(e) => setCopies(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {[4, 8, 12, 16, 20, 24, 30].map((n) => (
                    <option key={n} value={n}>
                      {n} Copies
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-600">
                <span>Zoom</span>
                <span>{zoom.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.5}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="mt-1 w-full accent-indigo-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Move X ({offsetX})
                </label>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={offsetX}
                  onChange={(e) => setOffsetX(Number(e.target.value))}
                  className="mt-1 w-full accent-indigo-600"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Move Y ({offsetY})
                </label>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                  className="mt-1 w-full accent-indigo-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Brightness ({brightness}%)
                </label>
                <input
                  type="range"
                  min={70}
                  max={140}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="mt-1 w-full accent-indigo-600"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Contrast ({contrast}%)
                </label>
                <input
                  type="range"
                  min={70}
                  max={140}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="mt-1 w-full accent-indigo-600"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={addBorder}
                onChange={(e) => setAddBorder(e.target.checked)}
                className="h-4 w-4 rounded accent-indigo-600"
              />
              Add thin cut border around photos
            </label>
          </div>

          <div className="flex flex-col gap-2.5 pt-2">
            <button
              disabled={!imageSrc}
              onClick={downloadSheetPdf}
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Printer className="h-4 w-4" />
              Download Print Sheet (PDF)
            </button>
            <button
              disabled={!imageSrc}
              onClick={downloadSinglePng}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Download Single Photo (PNG)
            </button>
            {imageSrc && (
              <button
                onClick={() => {
                  setZoom(1);
                  setOffsetX(0);
                  setOffsetY(0);
                  setBrightness(100);
                  setContrast(100);
                }}
                className="flex items-center justify-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Adjustments
              </button>
            )}
          </div>
        </div>

        {/* Preview Area */}
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">
                Print Sheet Preview ({paper.label})
              </h2>
              <span className="text-xs text-slate-500">
                {copies} × {preset.label}
              </span>
            </div>

            {!imageSrc ? (
              <div className="flex h-96 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-400">
                Upload a photo on the left to preview your print sheet
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-4">
                <div className="md:col-span-1">
                  <p className="mb-2 text-xs font-semibold text-slate-500">
                    Single Crop
                  </p>
                  <canvas
                    ref={singleCanvasRef}
                    className="w-full rounded-lg border border-slate-200 shadow-sm"
                  />
                </div>
                <div className="md:col-span-3">
                  <p className="mb-2 text-xs font-semibold text-slate-500">
                    Full Print Layout
                  </p>
                  <canvas
                    ref={sheetCanvasRef}
                    className="max-h-[520px] w-full rounded-lg border border-slate-200 object-contain shadow-sm"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
