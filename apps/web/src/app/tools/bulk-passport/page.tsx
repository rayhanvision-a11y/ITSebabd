"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { PDFDocument } from "pdf-lib";
import { Upload, Printer, Download, FileText, Trash2, Users } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

interface PersonPhoto {
  id: string;
  url: string;
  name: string;
  copies: number;
}

const PHOTO_SIZES = [
  { id: "pp40x50", label: "Passport (40×50 mm)", wMm: 40, hMm: 50 },
  { id: "pp35x45", label: "Visa / BD (35×45 mm)", wMm: 35, hMm: 45 },
  { id: "stamp", label: "Stamp (20×25 mm)", wMm: 20, hMm: 25 },
] as const;

const PAPER_SIZES = [
  { id: "a4", label: "A4 (210×297 mm)", wMm: 210, hMm: 297 },
  { id: "4r", label: "4R (102×152 mm)", wMm: 102, hMm: 152 },
] as const;

const DPI = 300;
const MM_TO_PX = DPI / 25.4;

export default function BulkPassportPage() {
  const [people, setPeople] = useState<PersonPhoto[]>([]);
  const [sizeId, setSizeId] = useState<(typeof PHOTO_SIZES)[number]["id"]>("pp40x50");
  const [paperId, setPaperId] = useState<(typeof PAPER_SIZES)[number]["id"]>("a4");
  const [showNames, setShowNames] = useState(false);
  const [printUrl, setPrintUrl] = useState<string | null>(null);

  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const seqRef = useRef(1);

  // Auto-receive image sent from QR Print Inbox
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const raw = sessionStorage.getItem("itsebabd_qr_transfer");
        if (!raw) return;
        sessionStorage.removeItem("itsebabd_qr_transfer");
        const parsed = JSON.parse(raw) as { url?: string; name?: string };
        if (!parsed.url) return;
        setPeople((prev) => [
          ...prev,
          {
            id: `person-${seqRef.current++}`,
            url: parsed.url!,
            name: (parsed.name ?? "").replace(/\.[^.]+$/, ""),
            copies: 4,
          },
        ]);
      } catch {
        // ignore invalid transfer
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    const added: PersonPhoto[] = files.map((file) => ({
      id: `person-${seqRef.current++}`,
      url: URL.createObjectURL(file),
      name: file.name.replace(/\.[^.]+$/, ""),
      copies: 4,
    }));
    setPeople((prev) => [...prev, ...added]);
  };

  const photoSize = PHOTO_SIZES.find((s) => s.id === sizeId) ?? PHOTO_SIZES[0];
  const paper = PAPER_SIZES.find((p) => p.id === paperId) ?? PAPER_SIZES[0];

  const loadImage = (url: string): Promise<HTMLImageElement | null> =>
    new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });

  const buildSheetCanvas = useCallback(async (): Promise<HTMLCanvasElement | null> => {
    const sw = Math.round(paper.wMm * MM_TO_PX);
    const sh = Math.round(paper.hMm * MM_TO_PX);
    const sheet = document.createElement("canvas");
    sheet.width = sw;
    sheet.height = sh;
    const ctx = sheet.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, sw, sh);

    if (people.length === 0) return sheet;

    const pw = Math.round(photoSize.wMm * MM_TO_PX);
    const ph = Math.round(photoSize.hMm * MM_TO_PX);
    const margin = Math.round(6 * MM_TO_PX);
    const gap = Math.round(3.5 * MM_TO_PX);

    const cols = Math.max(1, Math.floor((sw - margin * 2 + gap) / (pw + gap)));
    const startX = Math.round((sw - (cols * pw + (cols - 1) * gap)) / 2);

    // Preload unique images
    const loadedMap = new Map<string, HTMLImageElement>();
    for (const p of people) {
      const img = await loadImage(p.url);
      if (img) loadedMap.set(p.id, img);
    }

    // Flatten copies
    const slots: { img: HTMLImageElement; name: string }[] = [];
    for (const p of people) {
      const img = loadedMap.get(p.id);
      if (!img) continue;
      for (let c = 0; c < p.copies; c++) {
        slots.push({ img, name: p.name });
      }
    }

    for (let i = 0; i < slots.length; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * (pw + gap);
      const y = margin + row * (ph + gap);
      if (y + ph > sh - margin) break;

      const { img, name } = slots[i];

      // Center-crop cover draw
      const srcAspect = img.naturalWidth / img.naturalHeight;
      const dstAspect = pw / ph;
      let sx = 0;
      let sy = 0;
      let sW = img.naturalWidth;
      let sH = img.naturalHeight;
      if (srcAspect > dstAspect) {
        sW = img.naturalHeight * dstAspect;
        sx = (img.naturalWidth - sW) / 2;
      } else {
        sH = img.naturalWidth / dstAspect;
        sy = Math.max(0, (img.naturalHeight - sH) * 0.25);
      }

      ctx.drawImage(img, sx, sy, sW, sH, x, y, pw, ph);

      if (showNames && name.trim()) {
        const barH = Math.round(ph * 0.14);
        ctx.fillStyle = "rgba(255,255,255,0.88)";
        ctx.fillRect(x, y + ph - barH, pw, barH);
        ctx.fillStyle = "#0f172a";
        ctx.font = `bold ${Math.max(14, Math.round(barH * 0.58))}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(name.slice(0, 18), x + pw / 2, y + ph - barH / 2);
      }

      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, pw, ph);
    }

    return sheet;
  }, [people, photoSize, paper, showNames]);

  useEffect(() => {
    let active = true;
    const render = async () => {
      const sheet = await buildSheetCanvas();
      if (!active || !sheet || !previewRef.current) return;
      const pc = previewRef.current;
      pc.width = sheet.width;
      pc.height = sheet.height;
      pc.getContext("2d")?.drawImage(sheet, 0, 0);
    };
    void render();
    return () => {
      active = false;
    };
  }, [buildSheetCanvas]);

  const totalPhotos = people.reduce((s, p) => s + p.copies, 0);

  const downloadPdf = async () => {
    const sheet = await buildSheetCanvas();
    if (!sheet) return;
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
    link.download = `bulk-passport-${paper.id}-${totalPhotos}photos.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadPng = async () => {
    const sheet = await buildSheetCanvas();
    if (!sheet) return;
    const link = document.createElement("a");
    link.download = `bulk-passport-${paper.id}-${totalPhotos}photos.png`;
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
      title="বাল্ক পাসপোর্ট ফটো শিট (একাধিক মানুষের ছবি ১ পেজে)"
      bnSubtitle="স্কুল/কলেজ/ভর্তি বা পরিবারের ৪–৮ জনের ছবি একসাথে আপলোড করে ১টি A4 বা 4R পেজে সাজিয়ে প্রিন্ট করুন"
      badge={`Unique • ${totalPhotos} কপি প্রস্তুত`}
    >
      <div className="no-print grid gap-6 lg:grid-cols-12">
        {/* Left Controls */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-5 text-center hover:border-emerald-500 dark:border-emerald-700 dark:bg-emerald-950/30">
            <Upload className="h-6 w-6 text-emerald-600" />
            <span className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-100">
              একাধিক মানুষের ছবি সিলেক্ট করুন
            </span>
            <span className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              একসাথে ২, ৪, ৬ বা ১০ জনের ছবি আপলোড করা যাবে
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleUpload}
              className="hidden"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                ছবির সাইজ
              </label>
              <select
                value={sizeId}
                onChange={(e) =>
                  setSizeId(e.target.value as (typeof PHOTO_SIZES)[number]["id"])
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {PHOTO_SIZES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                পেজ সাইজ
              </label>
              <select
                value={paperId}
                onChange={(e) =>
                  setPaperId(e.target.value as (typeof PAPER_SIZES)[number]["id"])
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {PAPER_SIZES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <span>ছবির নিচে নাম প্রিন্ট করুন</span>
            <input
              type="checkbox"
              checked={showNames}
              onChange={(e) => setShowNames(e.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
          </label>

          {/* Uploaded People List */}
          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {people.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400 dark:border-slate-700">
                <Users className="mx-auto mb-1.5 h-6 w-6 opacity-50" />
                এখনো কোনো ছবি যোগ করা হয়নি
              </div>
            ) : (
              people.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800/70"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.url}
                    alt={p.name}
                    className="h-12 w-10 shrink-0 rounded border border-slate-200 object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <input
                      value={p.name}
                      onChange={(e) =>
                        setPeople((prev) =>
                          prev.map((x) =>
                            x.id === p.id ? { ...x, name: e.target.value } : x
                          )
                        )
                      }
                      placeholder="নাম (ঐচ্ছিক)"
                      className="w-full rounded border border-slate-200 bg-white px-2 py-0.5 text-xs dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    />
                    <div className="flex items-center gap-1">
                      {[2, 3, 4, 6].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() =>
                            setPeople((prev) =>
                              prev.map((x) =>
                                x.id === p.id ? { ...x, copies: n } : x
                              )
                            )
                          }
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            p.copies === n
                              ? "bg-emerald-600 text-white"
                              : "bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300"
                          }`}
                        >
                          {n} কপি
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPeople((prev) => prev.filter((x) => x.id !== p.id))
                    }
                    className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={people.length === 0}
              onClick={handlePrint}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow hover:bg-emerald-700 disabled:opacity-50"
            >
              <Printer className="h-4 w-4" /> সরাসরি প্রিন্ট ({totalPhotos} ছবি)
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={people.length === 0}
                onClick={downloadPdf}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5" /> PDF ডাউনলোড
              </button>
              <button
                type="button"
                disabled={people.length === 0}
                onClick={downloadPng}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
              >
                <Download className="h-3.5 w-3.5" /> PNG ডাউনলোড
              </button>
            </div>
          </div>
        </div>

        {/* Right Live Sheet Preview */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
              {paper.label} — লাইভ প্রিন্ট শিট
            </h2>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              {people.length} জন • মোট {totalPhotos} কপি
            </span>
          </div>
          <div className="flex justify-center rounded-xl bg-slate-100 p-4 dark:bg-slate-950">
            <canvas
              ref={previewRef}
              className="max-h-[600px] w-auto rounded bg-white shadow-md"
            />
          </div>
        </div>
      </div>

      {printUrl && (
        <div className="hidden print:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={printUrl} alt="Bulk Passport Sheet" className="h-auto w-full object-contain" />
        </div>
      )}
    </ToolShell>
  );
}
