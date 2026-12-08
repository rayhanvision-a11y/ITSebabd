"use client";

import { useState } from "react";
import { PDFDocument } from "pdf-lib";
import { Upload, FileDown, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

interface ImageItem {
  id: string;
  name: string;
  url: string;
  file: File;
}

export default function ImageToPdfPage() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const next = files.map((file) => ({
      id: `${file.name}-${Math.random().toString(36).slice(2)}`,
      name: file.name,
      url: URL.createObjectURL(file),
      file,
    }));
    setImages((prev) => [...prev, ...next]);
  };

  const moveItem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setImages(copy);
  };

  const removeItem = (id: string) => {
    setImages((prev) => prev.filter((item) => item.id !== id));
  };

  const generatePdf = async () => {
    if (images.length === 0) return;
    setIsGenerating(true);
    try {
      const pdfDoc = await PDFDocument.create();
      const a4W = 595.28;
      const a4H = 841.89;
      const margin = 24;

      for (const item of images) {
        const bytes = await item.file.arrayBuffer();
        const isPng = item.file.type.includes("png");
        const embedded = isPng
          ? await pdfDoc.embedPng(bytes)
          : await pdfDoc.embedJpg(bytes);

        const page = pdfDoc.addPage([a4W, a4H]);
        const maxW = a4W - margin * 2;
        const maxH = a4H - margin * 2;
        const scale = Math.min(maxW / embedded.width, maxH / embedded.height);
        const w = embedded.width * scale;
        const h = embedded.height * scale;

        page.drawImage(embedded, {
          x: (a4W - w) / 2,
          y: (a4H - h) / 2,
          width: w,
          height: h,
        });
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], {
        type: "application/pdf",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "combined-images.pdf";
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <ToolShell
      title="Image to PDF Converter"
      bnSubtitle="একাধিক JPG/PNG ছবি সাজিয়ে এক ক্লিকে PDF তৈরি করুন"
      badge="Free • Multi-Page A4"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed border-rose-200 bg-rose-50/50 px-5 py-3 text-sm font-semibold text-rose-700 hover:border-rose-400">
            <Upload className="h-4 w-4" />
            Add Images (JPG / PNG)
            <input
              type="file"
              accept="image/jpeg,image/png"
              multiple
              onChange={handleFiles}
              className="hidden"
            />
          </label>

          <button
            disabled={images.length === 0 || isGenerating}
            onClick={generatePdf}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-rose-700 disabled:opacity-50"
          >
            <FileDown className="h-4 w-4" />
            {isGenerating
              ? "Generating PDF..."
              : `Download PDF (${images.length} Pages)`}
          </button>
        </div>

        {images.length === 0 ? (
          <div className="mt-6 flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-400">
            Select one or more JPG/PNG images to combine into a PDF
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-4">
            {images.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-3"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.url}
                  alt={item.name}
                  className="h-40 w-full rounded-lg bg-white object-contain"
                />
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-slate-700">
                    {idx + 1}. {item.name}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => moveItem(idx, -1)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-200"
                      title="Move Up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => moveItem(idx, 1)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-200"
                      title="Move Down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="rounded p-1 text-rose-500 hover:bg-rose-100"
                      title="Remove"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ToolShell>
  );
}
