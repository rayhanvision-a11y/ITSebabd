"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Upload, Download } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

const PRESETS = [
  { id: "teletalk-photo", label: "Teletalk Photo (300×300 px)", w: 300, h: 300 },
  { id: "teletalk-sig", label: "Teletalk Signature (300×80 px)", w: 300, h: 80 },
  { id: "nu-admission", label: "NU Admission (120×150 px)", w: 120, h: 150 },
  { id: "custom", label: "Custom Pixels", w: 600, h: 600 },
];

export default function ImageResizerPage() {
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [presetId, setPresetId] = useState("teletalk-photo");
  const [width, setWidth] = useState(300);
  const [height, setHeight] = useState(300);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgUrl(url);
    };
    img.src = url;
  };

  const renderResized = useCallback(() => {
    const c = canvasRef.current;
    const img = imgRef.current;
    if (!c || !img) return;
    c.width = width;
    c.height = height;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
  }, [width, height]);

  useEffect(() => {
    if (imgUrl) renderResized();
  }, [imgUrl, renderResized]);

  const downloadJpg = () => {
    const c = canvasRef.current;
    if (!c) return;
    const link = document.createElement("a");
    link.download = `resized-${width}x${height}.jpg`;
    link.href = c.toDataURL("image/jpeg", 0.92);
    link.click();
  };

  return (
    <ToolShell
      title="Image Resizer & Job Photo Preset"
      bnSubtitle="চাকরি ও ভর্তি আবেদনের জন্য 300×300 ও 300×80 পিক্সেল ছবি রিসাইজ"
      badge="Free • Exact Pixels"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 p-5 text-center">
            <Upload className="h-6 w-6 text-indigo-600" />
            <span className="mt-1.5 text-xs font-semibold">
              {imgUrl ? "Change Image" : "Upload Photo / Signature"}
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={handleUpload}
              className="hidden"
            />
          </label>

          <select
            value={presetId}
            onChange={(e) => {
              const id = e.target.value;
              setPresetId(id);
              const found = PRESETS.find((p) => p.id === id);
              if (found && id !== "custom") {
                setWidth(found.w);
                setHeight(found.h);
              }
            }}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            {PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Width (px)
              </label>
              <input
                type="number"
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Height (px)
              </label>
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            disabled={!imgUrl}
            onClick={downloadJpg}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Download JPG ({width}×{height})
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
          <h2 className="mb-4 text-sm font-bold text-slate-800">
            Resized Preview ({width} × {height} px)
          </h2>
          {!imgUrl ? (
            <div className="flex h-72 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-400">
              Upload an image to resize
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              className="mx-auto rounded-lg border border-slate-200 shadow-sm"
            />
          )}
        </div>
      </div>
    </ToolShell>
  );
}
