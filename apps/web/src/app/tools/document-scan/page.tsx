"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { PDFDocument } from "pdf-lib";
import {
  Upload,
  Download,
  Printer,
  Wand2,
  Crop,
  RotateCw,
  RotateCcw,
  ScanText,
  Copy,
  Check,
  FileText,
} from "lucide-react";
import { ToolShell } from "@/components/ToolShell";
import { autoCropDocumentImage } from "@/lib/docAutoCrop";

export default function DocumentScanPage() {
  const [rawSrc, setRawSrc] = useState<string | null>(null);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [autoCropOnUpload, setAutoCropOnUpload] = useState(true);
  const [wasAutoCropped, setWasAutoCropped] = useState(false);
  const [cropping, setCropping] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [mode, setMode] = useState<"original" | "magic-bw" | "magic-color">(
    "magic-bw"
  );
  const [threshold, setThreshold] = useState(145);
  const [contrast, setContrast] = useState(130);

  // Image to Text (OCR) state
  const [ocrLang, setOcrLang] = useState<"ben+eng" | "eng" | "ben">("ben+eng");
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState({ status: "", pct: 0 });
  const [extractedText, setExtractedText] = useState("");
  const [copiedText, setCopiedText] = useState(false);
  const [printImageUrl, setPrintImageUrl] = useState<string | null>(null);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const loadIntoImage = useCallback((url: string) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imgRef.current = img;
      setImageSrc(url);
    };
    img.src = url;
  }, []);

  const renderFirstPdfPageToUrl = async (file: File): Promise<string> => {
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
    const viewport = page.getViewport({ scale: 2.2 });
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
    setRotation(0);
    setExtractedText("");
    setCropping(true);

    try {
      const isPdf =
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");
      const url = isPdf
        ? await renderFirstPdfPageToUrl(file)
        : URL.createObjectURL(file);

      setRawSrc(url);

      if (autoCropOnUpload) {
        const res = await autoCropDocumentImage(url);
        setWasAutoCropped(res.cropped);
        loadIntoImage(res.croppedUrl);
      } else {
        setWasAutoCropped(false);
        loadIntoImage(url);
      }
    } finally {
      setCropping(false);
    }
  };

  const runAutoCropNow = async () => {
    if (!rawSrc) return;
    setCropping(true);
    try {
      const res = await autoCropDocumentImage(rawSrc);
      setWasAutoCropped(res.cropped);
      loadIntoImage(res.croppedUrl);
    } finally {
      setCropping(false);
    }
  };

  const restoreOriginal = () => {
    if (!rawSrc) return;
    setWasAutoCropped(false);
    setRotation(0);
    loadIntoImage(rawSrc);
  };

  const processCanvas = useCallback(() => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;

    const isSwapped = rotation % 180 !== 0;
    const cw = isSwapped ? img.height : img.width;
    const ch = isSwapped ? img.width : img.height;

    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, cw, ch);

    ctx.save();
    ctx.filter =
      mode === "magic-color"
        ? `contrast(${contrast}%) brightness(108%)`
        : "none";
    ctx.translate(cw / 2, ch / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    ctx.restore();
    ctx.filter = "none";

    if (mode === "magic-bw") {
      const imageData = ctx.getImageData(0, 0, cw, ch);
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
  }, [mode, threshold, contrast, rotation]);

  useEffect(() => {
    if (imageSrc) processCanvas();
  }, [imageSrc, processCanvas]);

  // Auto-receive image sent from QR Print Inbox
  useEffect(() => {
    const id = setTimeout(async () => {
      try {
        const raw = sessionStorage.getItem("itsebabd_qr_transfer");
        if (!raw) return;
        sessionStorage.removeItem("itsebabd_qr_transfer");
        const parsed = JSON.parse(raw) as { url?: string };
        if (!parsed.url) return;
        setRawSrc(parsed.url);
        const res = await autoCropDocumentImage(parsed.url);
        setWasAutoCropped(res.cropped);
        loadIntoImage(res.croppedUrl);
      } catch {
        // ignore invalid transfer
      }
    }, 0);
    return () => clearTimeout(id);
  }, [loadIntoImage]);

  const runImageToText = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setOcrLoading(true);
    setOcrProgress({ status: "OCR ইঞ্জিন লোড হচ্ছে...", pct: 10 });
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker(ocrLang, 1, {
        logger: (m) => {
          if (m.status === "recognizing text" && typeof m.progress === "number") {
            setOcrProgress({
              status: "ডকুমেন্ট থেকে টেক্সট পড়া হচ্ছে...",
              pct: Math.round(20 + m.progress * 75),
            });
          }
        },
      });
      try {
        const res = await worker.recognize(dataUrl);
        setExtractedText((res.data.text ?? "").trim());
        setOcrProgress({ status: "সম্পন্ন!", pct: 100 });
      } finally {
        await worker.terminate();
      }
    } catch {
      setOcrProgress({ status: "টেক্সট পড়তে সমস্যা হয়েছে, আবার চেষ্টা করুন।", pct: 0 });
    } finally {
      setOcrLoading(false);
    }
  };

  const copyExtractedText = () => {
    if (!extractedText) return;
    navigator.clipboard.writeText(extractedText);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 1500);
  };

  const downloadTxt = () => {
    if (!extractedText) return;
    const blob = new Blob([extractedText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "document-text.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadWordDoc = () => {
    if (!extractedText) return;
    const html = `<!doctype html><html><head><meta charset="utf-8" /></head><body style="font-family: Arial, sans-serif; white-space: pre-wrap; line-height: 1.6;">${extractedText
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")}</body></html>`;
    const blob = new Blob([html], { type: "application/msword;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "document-text.doc";
    link.click();
    URL.revokeObjectURL(url);
  };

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

  const handlePrintNow = () => {
    if (!canvasRef.current) return;
    setPrintImageUrl(canvasRef.current.toDataURL("image/png"));
    setTimeout(() => {
      window.print();
    }, 150);
  };

  return (
    <ToolShell
      title="A4 Print Ready & Image to Text (OCR)"
      bnSubtitle="যেকোনো ডকুমেন্ট আপলোড করলেই অটো-ক্রপ, ক্লিন, A4 প্রিন্ট-রেডি এবং Image to Text (বাংলা + English) করুন"
      badge="Free • Auto-Crop + OCR"
    >
      <div className="no-print grid gap-6 lg:grid-cols-12">
        {/* Left Controls */}
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-5 text-center transition hover:border-emerald-500 dark:border-emerald-700 dark:bg-emerald-950/30">
            <Upload className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            <span className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-100">
              {cropping
                ? "অটো-ক্রপ হচ্ছে..."
                : imageSrc
                ? "অন্য ডকুমেন্ট আপলোড করুন"
                : "ডকুমেন্ট ছবি বা PDF আপলোড করুন"}
            </span>
            <span className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              JPG, PNG, WebP বা PDF — আপলোডেই অটো ক্রপ হবে
            </span>
            <input
              type="file"
              accept="image/*,application/pdf,.pdf"
              onChange={handleUpload}
              className="hidden"
            />
          </label>

          {/* Auto-Crop & Rotate Controls */}
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
            <label className="flex cursor-pointer items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <Crop className="h-3.5 w-3.5 text-emerald-600" />
                আপলোড করলেই অটো-ক্রপ
              </span>
              <input
                type="checkbox"
                checked={autoCropOnUpload}
                onChange={(e) => setAutoCropOnUpload(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
            </label>

            <div className="grid grid-cols-3 gap-1.5 pt-1">
              <button
                type="button"
                disabled={!rawSrc || cropping}
                onClick={runAutoCropNow}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-40 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
              >
                <Crop className="h-3 w-3" /> অটো ক্রপ
              </button>
              <button
                type="button"
                disabled={!imageSrc}
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <RotateCw className="h-3 w-3" /> ৯০° ঘোরান
              </button>
              <button
                type="button"
                disabled={!rawSrc}
                onClick={restoreOriginal}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <RotateCcw className="h-3 w-3" /> অরিজিনাল
              </button>
            </div>
          </div>

          {/* Scan Mode */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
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
                  className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                    mode === m.id
                      ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {mode === "magic-bw" && (
            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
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
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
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

          {/* Image to Text (OCR) Action Box */}
          <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 dark:border-amber-900/60 dark:bg-amber-950/20">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900 dark:text-amber-300">
                <ScanText className="h-4 w-4" /> Image to Text (OCR)
              </span>
              <select
                value={ocrLang}
                onChange={(e) =>
                  setOcrLang(e.target.value as "ben+eng" | "eng" | "ben")
                }
                className="rounded-lg border border-amber-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-800 dark:border-amber-800 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="ben+eng">বাংলা + English</option>
                <option value="eng">English Only</option>
                <option value="ben">শুধু বাংলা</option>
              </select>
            </div>
            <button
              type="button"
              disabled={!imageSrc || ocrLoading}
              onClick={runImageToText}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-amber-600 disabled:opacity-50"
            >
              <ScanText className="h-4 w-4" />
              {ocrLoading
                ? `${ocrProgress.status} (${ocrProgress.pct}%)`
                : "ছবি থেকে টেক্সট বের করুন (OCR)"}
            </button>
          </div>

          {/* Print & Download Actions */}
          <div className="flex flex-col gap-2 pt-1">
            <button
              disabled={!imageSrc}
              onClick={downloadA4Pdf}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              <FileText className="h-4 w-4" />
              Download A4 Print PDF
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={!imageSrc}
                onClick={handlePrintNow}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Printer className="h-4 w-4" /> সরাসরি প্রিন্ট
              </button>
              <button
                disabled={!imageSrc}
                onClick={downloadPng}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Download className="h-4 w-4" /> PNG ডাউনলোড
              </button>
            </div>
          </div>
        </div>

        {/* Right Preview + Extracted Text Area */}
        <div className="space-y-5 lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                Cleaned &amp; Auto-Cropped A4 Preview
              </h2>
              {wasAutoCropped && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  ✓ অটো-ক্রপ সম্পন্ন
                </span>
              )}
            </div>
            {!imageSrc ? (
              <div className="flex h-96 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-400 dark:border-slate-700 dark:bg-slate-950">
                যেকোনো ডকুমেন্ট ছবি বা PDF আপলোড করলে এখানে অটো-ক্রপ হয়ে দেখাবে
              </div>
            ) : (
              <canvas
                ref={canvasRef}
                className="mx-auto max-h-[540px] w-full rounded-lg border border-slate-200 bg-white object-contain shadow-sm dark:border-slate-700"
              />
            )}
          </div>

          {/* Image to Text Output Panel */}
          {(ocrLoading || extractedText) && (
            <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm dark:border-amber-900/50 dark:bg-slate-900">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  <ScanText className="h-4 w-4 text-amber-500" />
                  এক্সট্র্যাক্ট করা টেক্সট (Image to Text)
                </h3>
                {extractedText && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={copyExtractedText}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      {copiedText ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> কপি হয়েছে!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> সব কপি করুন
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={downloadTxt}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Download className="h-3.5 w-3.5" /> TXT
                    </button>
                    <button
                      type="button"
                      onClick={downloadWordDoc}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                    >
                      <FileText className="h-3.5 w-3.5" /> Word (.doc)
                    </button>
                  </div>
                )}
              </div>

              {ocrLoading ? (
                <div className="py-8 text-center">
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-300">
                    {ocrProgress.status} ({ocrProgress.pct}%)
                  </p>
                  <div className="mx-auto mt-3 h-2 w-full max-w-md overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all duration-300"
                      style={{ width: `${ocrProgress.pct}%` }}
                    />
                  </div>
                </div>
              ) : (
                <textarea
                  rows={8}
                  value={extractedText}
                  onChange={(e) => setExtractedText(e.target.value)}
                  placeholder="এখানে এক্সট্র্যাক্ট করা টেক্সট দেখাবে..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Print-Only View */}
      {printImageUrl && (
        <div className="hidden print:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={printImageUrl}
            alt="Print Document"
            className="h-auto w-full object-contain"
          />
        </div>
      )}
    </ToolShell>
  );
}
