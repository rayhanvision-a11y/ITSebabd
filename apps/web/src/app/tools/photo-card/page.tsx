"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Upload, Download } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

export default function PhotoCardPage() {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [brand, setBrand] = useState("REVUS NEWS");
  const [headline, setHeadline] = useState("নতুন ডিজিটাল স্টুডিও সেবা এখন সবার জন্য উন্মুক্ত");
  const [footerNote, setFooterNote] = useState("তারিখ: ০৮ ডিসেম্বর ২০২৬ • revus.studio");
  const [themeColor, setThemeColor] = useState("#059669");

  const imgRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImageUrl(url);
    };
    img.src = url;
  };

  const renderCard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = 1080;
    const h = 1080;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, w, h);

    // Top image area (62%)
    const imgH = 680;
    if (imgRef.current) {
      const img = imgRef.current;
      const scale = Math.max(w / img.width, imgH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, imgH);
      ctx.clip();
      ctx.drawImage(img, (w - dw) / 2, (imgH - dh) / 2, dw, dh);
      ctx.restore();
    } else {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 0, w, imgH);
    }

    // Accent bar
    ctx.fillStyle = themeColor;
    ctx.fillRect(0, imgH, w, 14);

    // Brand badge
    ctx.fillStyle = themeColor;
    ctx.fillRect(48, 40, 260, 56);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText(brand.slice(0, 18), 70, 78);

    // Headline text wrap
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 46px sans-serif";
    const words = headline.split(" ");
    let line = "";
    let y = imgH + 95;
    for (const word of words) {
      const test = line + word + " ";
      if (ctx.measureText(test).width > w - 120) {
        ctx.fillText(line, 60, y);
        line = word + " ";
        y += 62;
      } else {
        line = test;
      }
    }
    ctx.fillText(line, 60, y);

    // Footer
    ctx.fillStyle = "#94a3b8";
    ctx.font = "26px sans-serif";
    ctx.fillText(footerNote, 60, h - 55);
  }, [brand, headline, footerNote, themeColor]);

  useEffect(() => {
    renderCard();
  }, [imageUrl, renderCard]);

  const downloadPng = () => {
    const c = canvasRef.current;
    if (!c) return;
    const link = document.createElement("a");
    link.download = "photo-card.png";
    link.href = c.toDataURL("image/png");
    link.click();
  };

  return (
    <ToolShell
      title="Photo Card Maker"
      bnSubtitle="সোশ্যাল মিডিয়া, নিউজ বা শুভেচ্ছা ফটো কার্ড তৈরি করুন"
      badge="Free • 1080×1080 PNG"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 p-5 text-center">
            <Upload className="h-6 w-6 text-emerald-600" />
            <span className="mt-1.5 text-xs font-semibold text-slate-800">
              {imageUrl ? "Change Photo" : "Upload Card Photo"}
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={handleUpload}
              className="hidden"
            />
          </label>

          <input
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="Brand / Channel Name"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            placeholder="Headline Text"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={footerNote}
            onChange={(e) => setFooterNote(e.target.value)}
            placeholder="Footer / Date"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Accent Color
            </label>
            <input
              type="color"
              value={themeColor}
              onChange={(e) => setThemeColor(e.target.value)}
              className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-slate-200"
            />
          </div>

          <button
            onClick={downloadPng}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Download className="h-4 w-4" />
            Download Photo Card (PNG)
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
          <canvas
            ref={canvasRef}
            className="mx-auto max-h-[540px] w-auto rounded-xl border border-slate-200 shadow"
          />
        </div>
      </div>
    </ToolShell>
  );
}
