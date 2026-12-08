"use client";

import { useState, useRef, useEffect } from "react";
import { RotateCw, Check, X } from "lucide-react";

interface NidCropModalProps {
  imageUrl: string;
  title: string;
  onSave: (croppedDataUrl: string) => void;
  onClose: () => void;
}

export function NidCropModal({
  imageUrl,
  title,
  onSave,
  onClose,
}: NidCropModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [rotation, setRotation] = useState(0);
  // Normalized crop box [0..1]
  const [crop, setCrop] = useState({ x: 0.05, y: 0.05, w: 0.9, h: 0.9 });
  const [dragMode, setDragMode] = useState<
    null | "move" | "nw" | "ne" | "sw" | "se"
  >(null);
  const dragStartRef = useRef({
    clientX: 0,
    clientY: 0,
    crop: { x: 0.05, y: 0.05, w: 0.9, h: 0.9 },
  });

  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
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
        setCrop({
          ...start,
          w: Math.max(0.15, Math.min(1 - start.x, start.w + dx)),
          h: Math.max(0.15, Math.min(1 - start.y, start.h + dy)),
        });
      } else if (dragMode === "nw") {
        const nx = Math.max(0, Math.min(start.x + start.w - 0.15, start.x + dx));
        const ny = Math.max(0, Math.min(start.y + start.h - 0.15, start.y + dy));
        setCrop({
          x: nx,
          y: ny,
          w: start.w - (nx - start.x),
          h: start.h - (ny - start.y),
        });
      } else if (dragMode === "ne") {
        const ny = Math.max(0, Math.min(start.y + start.h - 0.15, start.y + dy));
        setCrop({
          x: start.x,
          y: ny,
          w: Math.max(0.15, Math.min(1 - start.x, start.w + dx)),
          h: start.h - (ny - start.y),
        });
      } else if (dragMode === "sw") {
        const nx = Math.max(0, Math.min(start.x + start.w - 0.15, start.x + dx));
        setCrop({
          x: nx,
          y: start.y,
          w: start.w - (nx - start.x),
          h: Math.max(0.15, Math.min(1 - start.y, start.h + dy)),
        });
      }
    };

    const handleUp = () => setDragMode(null);
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
  }, [dragMode]);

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

  const applyCrop = () => {
    const img = imgRef.current;
    if (!img) return;

    // First draw rotated image onto a temp canvas
    const rad = (rotation * Math.PI) / 180;
    const isSwapped = rotation % 180 !== 0;
    const rw = isSwapped ? img.naturalHeight : img.naturalWidth;
    const rh = isSwapped ? img.naturalWidth : img.naturalHeight;

    const rotCanvas = document.createElement("canvas");
    rotCanvas.width = rw;
    rotCanvas.height = rh;
    const rCtx = rotCanvas.getContext("2d");
    if (!rCtx) return;

    rCtx.translate(rw / 2, rh / 2);
    rCtx.rotate(rad);
    rCtx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);

    // Then extract crop box
    const sx = Math.round(crop.x * rw);
    const sy = Math.round(crop.y * rh);
    const sw = Math.round(crop.w * rw);
    const sh = Math.round(crop.h * rh);

    const outCanvas = document.createElement("canvas");
    outCanvas.width = sw;
    outCanvas.height = sh;
    const oCtx = outCanvas.getContext("2d");
    if (!oCtx) return;
    oCtx.drawImage(rotCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

    onSave(outCanvas.toDataURL("image/png"));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h3 className="text-sm font-bold">{title}</h3>
            <p className="text-xs text-slate-400">
              কোণাগুলো টেনে কার্ডের অংশটুকু সিলেক্ট করুন
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700"
            >
              <RotateCw className="h-3.5 w-3.5" />
              Rotate 90°
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center bg-slate-950 p-6">
          <div
            ref={containerRef}
            className="relative inline-block max-h-[60vh] select-none overflow-hidden"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={imageUrl}
              alt="Crop target"
              style={{ transform: `rotate(${rotation}deg)` }}
              className="max-h-[58vh] w-auto object-contain transition-transform"
              draggable={false}
            />

            {/* Crop Overlay */}
            <div
              onPointerDown={(e) => startDrag(e, "move")}
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.w * 100}%`,
                height: `${crop.h * 100}%`,
              }}
              className="absolute cursor-move border-2 border-emerald-400 bg-emerald-400/10 shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]"
            >
              <div
                onPointerDown={(e) => startDrag(e, "nw")}
                className="absolute -left-2 -top-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-white bg-emerald-500"
              />
              <div
                onPointerDown={(e) => startDrag(e, "ne")}
                className="absolute -right-2 -top-2 h-4 w-4 cursor-nesw-resize rounded-full border-2 border-white bg-emerald-500"
              />
              <div
                onPointerDown={(e) => startDrag(e, "sw")}
                className="absolute -bottom-2 -left-2 h-4 w-4 cursor-nesw-resize rounded-full border-2 border-white bg-emerald-500"
              />
              <div
                onPointerDown={(e) => startDrag(e, "se")}
                className="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-white bg-emerald-500"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-800 px-5 py-3.5">
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={applyCrop}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            <Check className="h-4 w-4" />
            Save Crop
          </button>
        </div>
      </div>
    </div>
  );
}
