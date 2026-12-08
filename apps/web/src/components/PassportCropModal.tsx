"use client";

import { useState, useRef, useEffect } from "react";
import { Crop, X } from "lucide-react";

interface PassportCropModalProps {
  imageUrl: string;
  onConfirm: (croppedDataUrl: string, croppedFile: File) => void;
  onCancel: () => void;
}

export function PassportCropModal({
  imageUrl,
  onConfirm,
  onCancel,
}: PassportCropModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Normalized crop box [0..1]
  const [crop, setCrop] = useState({ x: 0.2, y: 0.08, w: 0.5, h: 0.625 });
  const [aspectRatio, setAspectRatio] = useState(4 / 5); // 40:50 mm
  const [dragMode, setDragMode] = useState<
    null | "move" | "nw" | "ne" | "sw" | "se"
  >(null);
  const dragStartRef = useRef({
    clientX: 0,
    clientY: 0,
    crop: { x: 0.2, y: 0.08, w: 0.5, h: 0.625 },
  });

  // Auto-suggest 40:50 crop box around face/upper body on image load
  const handleImageLoad = () => {
    const img = imgRef.current;
    if (!img) return;
    const natW = img.naturalWidth;
    const natH = img.naturalHeight;
    if (!natW || !natH) return;

    // Normalized box width/height that corresponds to 4:5 in pixel space
    const imgRatio = natW / natH;
    // Target normalized h = (w * imgRatio) / 0.8
    setAspectRatio(0.8 / imgRatio);

    // Scan downsampled image for skin-tone cluster to auto-position around head/shoulders
    const sw = 120;
    const sh = Math.max(1, Math.round(120 / imgRatio));
    const c = document.createElement("canvas");
    c.width = sw;
    c.height = sh;
    const ctx = c.getContext("2d");
    let centerX = 0.5;
    let topY = 0.08;

    if (ctx) {
      ctx.drawImage(img, 0, 0, sw, sh);
      const { data } = ctx.getImageData(0, 0, sw, sh);
      let sumX = 0;
      let sumY = 0;
      let count = 0;
      // Search top 55% for face skin tones
      const maxY = Math.round(sh * 0.55);
      for (let y = 0; y < maxY; y++) {
        for (let x = 0; x < sw; x++) {
          const i = (y * sw + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          if (
            r > 95 &&
            g > 40 &&
            b > 20 &&
            Math.max(r, g, b) - Math.min(r, g, b) > 15 &&
            Math.abs(r - g) > 12 &&
            r > g &&
            r > b
          ) {
            sumX += x / sw;
            sumY += y / sh;
            count++;
          }
        }
      }
      if (count > 25) {
        centerX = sumX / count;
        const faceY = sumY / count;
        topY = Math.max(0.03, faceY - 0.14);
      }
    }

    const boxH = Math.min(0.75, 0.58);
    const boxW = Math.min(0.85, (boxH * 0.8) / imgRatio);
    const finalH = (boxW * imgRatio) / 0.8;

    const x = Math.max(0.02, Math.min(0.98 - boxW, centerX - boxW / 2));
    const y = Math.max(0.02, Math.min(0.98 - finalH, topY));
    setCrop({ x, y, w: boxW, h: finalH });
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragMode || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const dx = (e.clientX - dragStartRef.current.clientX) / rect.width;
      const dy = (e.clientY - dragStartRef.current.clientY) / rect.height;
      const start = dragStartRef.current.crop;

      if (dragMode === "move") {
        setCrop({
          ...start,
          x: Math.max(0, Math.min(1 - start.w, start.x + dx)),
          y: Math.max(0, Math.min(1 - start.h, start.y + dy)),
        });
      } else if (dragMode === "se") {
        const nw = Math.max(0.15, Math.min(1 - start.x, start.w + dx));
        const nh = nw / aspectRatio;
        if (start.y + nh <= 1) {
          setCrop({ x: start.x, y: start.y, w: nw, h: nh });
        }
      } else if (dragMode === "sw") {
        const nw = Math.max(0.15, Math.min(start.x + start.w, start.w - dx));
        const nx = start.x + start.w - nw;
        const nh = nw / aspectRatio;
        if (start.y + nh <= 1 && nx >= 0) {
          setCrop({ x: nx, y: start.y, w: nw, h: nh });
        }
      } else if (dragMode === "ne") {
        const nw = Math.max(0.15, Math.min(1 - start.x, start.w + dx));
        const nh = nw / aspectRatio;
        const ny = start.y + start.h - nh;
        if (ny >= 0) {
          setCrop({ x: start.x, y: ny, w: nw, h: nh });
        }
      } else if (dragMode === "nw") {
        const nw = Math.max(0.15, Math.min(start.x + start.w, start.w - dx));
        const nx = start.x + start.w - nw;
        const nh = nw / aspectRatio;
        const ny = start.y + start.h - nh;
        if (nx >= 0 && ny >= 0) {
          setCrop({ x: nx, y: ny, w: nw, h: nh });
        }
      }
    };

    const onUp = () => setDragMode(null);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [dragMode, aspectRatio]);

  const startDrag = (
    e: React.PointerEvent,
    mode: "move" | "nw" | "ne" | "sw" | "se"
  ) => {
    e.stopPropagation();
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      crop: { ...crop },
    };
    setDragMode(mode);
  };

  const confirmCrop = () => {
    const img = imgRef.current;
    if (!img) return;
    const sx = Math.round(crop.x * img.naturalWidth);
    const sy = Math.round(crop.y * img.naturalHeight);
    const sw = Math.max(20, Math.round(crop.w * img.naturalWidth));
    const sh = Math.max(20, Math.round(crop.h * img.naturalHeight));

    const canvas = document.createElement("canvas");
    canvas.width = 472;
    canvas.height = 590;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL("image/png");
    canvas.toBlob((blob) => {
      const file = new File([blob ?? new Blob()], "cropped-passport.png", {
        type: "image/png",
      });
      onConfirm(dataUrl, file);
    }, "image/png");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <Crop className="h-4 w-4 text-emerald-600" />
            <span>পাসপোর্ট সাইজে ছবি ক্রপ করুন</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Crop Canvas */}
        <div className="flex items-center justify-center bg-slate-950 p-4">
          <div
            ref={containerRef}
            className="relative inline-block max-h-[60vh] select-none overflow-hidden"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={imageUrl}
              alt="Crop preview"
              onLoad={handleImageLoad}
              className="max-h-[58vh] w-auto object-contain"
              draggable={false}
            />

            <div
              onPointerDown={(e) => startDrag(e, "move")}
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.w * 100}%`,
                height: `${crop.h * 100}%`,
              }}
              className="absolute cursor-move border-2 border-dashed border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]"
            >
              <div
                onPointerDown={(e) => startDrag(e, "nw")}
                className="absolute -left-1.5 -top-1.5 h-3.5 w-3.5 cursor-nwse-resize border border-white bg-emerald-500"
              />
              <div
                onPointerDown={(e) => startDrag(e, "ne")}
                className="absolute -right-1.5 -top-1.5 h-3.5 w-3.5 cursor-nesw-resize border border-white bg-emerald-500"
              />
              <div
                onPointerDown={(e) => startDrag(e, "sw")}
                className="absolute -bottom-1.5 -left-1.5 h-3.5 w-3.5 cursor-nesw-resize border border-white bg-emerald-500"
              />
              <div
                onPointerDown={(e) => startDrag(e, "se")}
                className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize border border-white bg-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">
              কোণা বা ধার টেনে ফ্রেম বড়-ছোট করুন
            </span>
            <span className="font-bold text-emerald-700">
              অনুপাত ৪০:৫০ মিমি
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={confirmCrop}
              className="rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              ক্রপ নিশ্চিত করুন
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
