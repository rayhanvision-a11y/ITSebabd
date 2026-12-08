"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { PDFDocument } from "pdf-lib";
import { Upload, Download, Printer } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

const DPI = 300;
const MM_TO_PX = DPI / 25.4;

export default function JointPhotoPage() {
  const [leftUrl, setLeftUrl] = useState<string | null>(null);
  const [rightUrl, setRightUrl] = useState<string | null>(null);
  const [bgColor, setBgColor] = useState("#ffffff");
  const [copies, setCopies] = useState(6);

  const leftImgRef = useRef<HTMLImageElement | null>(null);
  const rightImgRef = useRef<HTMLImageElement | null>(null);
  const singleRef = useRef<HTMLCanvasElement | null>(null);

  const loadImg = (
    e: React.ChangeEvent<HTMLInputElement>,
    side: "left" | "right"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (side === "left") {
        leftImgRef.current = img;
        setLeftUrl(url);
      } else {
        rightImgRef.current = img;
        setRightUrl(url);
      }
    };
    img.src = url;
  };

  const renderJoint = useCallback(() => {
    const canvas = singleRef.current;
    if (!canvas) return;
    // Joint photo standard ~50x40mm
    const w = Math.round(50 * MM_TO_PX);
    const h = Math.round(40 * MM_TO_PX);
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    const drawHalf = (img: HTMLImageElement | null, x: number, halfW: number) => {
      if (!img) return;
      const scale = Math.max(halfW / img.width, h / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, 0, halfW, h);
      ctx.clip();
      ctx.drawImage(img, x + (halfW - dw) / 2, (h - dh) / 2, dw, dh);
      ctx.restore();
    };

    drawHalf(leftImgRef.current, 0, w / 2);
    drawHalf(rightImgRef.current, w / 2, w / 2);

    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
  }, [bgColor]);

  useEffect(() => {
    if (leftUrl || rightUrl) renderJoint();
  }, [leftUrl, rightUrl, renderJoint]);

  const downloadPng = () => {
    const c = singleRef.current;
    if (!c) return;
    const link = document.createElement("a");
    link.download = "joint-photo.png";
    link.href = c.toDataURL("image/png");
    link.click();
  };

  const downloadA4Pdf = async () => {
    const single = singleRef.current;
    if (!single) return;
    const sw = Math.round(210 * MM_TO_PX);
    const sh = Math.round(297 * MM_TO_PX);
    const sheet = document.createElement("canvas");
    sheet.width = sw;
    sheet.height = sh;
    const ctx = sheet.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, sw, sh);

    const margin = Math.round(10 * MM_TO_PX);
    const gap = Math.round(5 * MM_TO_PX);
    const cols = Math.floor((sw - margin * 2 + gap) / (single.width + gap));

    for (let i = 0; i < copies; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = margin + col * (single.width + gap);
      const y = margin + row * (single.height + gap);
      if (y + single.height > sh - margin) break;
      ctx.drawImage(single, x, y);
    }

    const jpgUrl = sheet.toDataURL("image/jpeg", 0.95);
    const jpgBytes = await fetch(jpgUrl).then((r) => r.arrayBuffer());
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([210 * 2.83465, 297 * 2.83465]);
    const embedded = await pdfDoc.embedJpg(jpgBytes);
    page.drawImage(embedded, {
      x: 0,
      y: 0,
      width: 210 * 2.83465,
      height: 297 * 2.83465,
    });
    const bytes = await pdfDoc.save();
    const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "joint-photo-a4.pdf";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ToolShell
      title="Joint Photo Maker"
      bnSubtitle="দুটি ছবি একসাথে করে যৌথ পাসপোর্ট/ব্যাংক অ্যাকাউন্টের ছবি ও A4 প্রিন্ট"
      badge="Free • 50×40mm Joint"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 p-4 text-center hover:border-indigo-400">
              <Upload className="h-5 w-5 text-indigo-600" />
              <span className="mt-1.5 text-xs font-semibold">
                {leftUrl ? "Left Uploaded" : "Left Person"}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => loadImg(e, "left")}
                className="hidden"
              />
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 p-4 text-center hover:border-indigo-400">
              <Upload className="h-5 w-5 text-indigo-600" />
              <span className="mt-1.5 text-xs font-semibold">
                {rightUrl ? "Right Uploaded" : "Right Person"}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => loadImg(e, "right")}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Background Color
            </label>
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-slate-200"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              A4 Print Copies
            </label>
            <select
              value={copies}
              onChange={(e) => setCopies(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {[3, 6, 9, 12, 15, 18].map((n) => (
                <option key={n} value={n}>
                  {n} Copies
                </option>
              ))}
            </select>
          </div>

          <button
            disabled={!leftUrl && !rightUrl}
            onClick={downloadA4Pdf}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Printer className="h-4 w-4" />
            Download A4 Print PDF
          </button>
          <button
            disabled={!leftUrl && !rightUrl}
            onClick={downloadPng}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Download Joint PNG
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
          <h2 className="mb-4 text-sm font-bold text-slate-800">
            Joint Photo Preview
          </h2>
          {!leftUrl && !rightUrl ? (
            <div className="flex h-80 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-400">
              Upload left and right photos to create a joint photo
            </div>
          ) : (
            <canvas
              ref={singleRef}
              className="mx-auto max-h-96 rounded-xl border border-slate-200 shadow-sm"
            />
          )}
        </div>
      </div>
    </ToolShell>
  );
}
