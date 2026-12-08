"use client";

import { useRef, useState } from "react";
import { Download, Eraser } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

export default function DigitalSignaturePage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [penColor, setPenColor] = useState("#0f172a");
  const [penSize, setPenSize] = useState(3);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    setIsDrawing(true);
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDraw = () => {
    setIsDrawing(false);
  };

  const clearPad = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = "digital-signature.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <ToolShell
      title="Digital Signature Maker"
      bnSubtitle="স্বচ্ছ (Transparent) ডিজিটাল সিগনেচার তৈরি ও PNG ডাউনলোড"
      badge="Free • Transparent PNG"
    >
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Ink:</span>
              {["#0f172a", "#1d4ed8", "#047857"].map((color) => (
                <button
                  key={color}
                  onClick={() => setPenColor(color)}
                  className={`h-6 w-6 rounded-full border-2 ${
                    penColor === color ? "border-indigo-500 scale-110" : "border-white"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">
                Width:
              </span>
              <input
                type="range"
                min={1}
                max={8}
                value={penSize}
                onChange={(e) => setPenSize(Number(e.target.value))}
                className="w-24 accent-teal-600"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={clearPad}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Eraser className="h-3.5 w-3.5" />
              Clear
            </button>
            <button
              onClick={downloadPng}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700"
            >
              <Download className="h-3.5 w-3.5" />
              Download Transparent PNG
            </button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={900}
          height={340}
          onPointerDown={startDraw}
          onPointerMove={draw}
          onPointerUp={stopDraw}
          onPointerLeave={stopDraw}
          className="w-full touch-none rounded-xl border-2 border-dashed border-slate-300 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:16px_16px] cursor-crosshair"
        />
        <p className="mt-2 text-center text-xs text-slate-400">
          মাউস বা টাচস্ক্রিন দিয়ে উপরের বক্সে স্বাক্ষর করুন — ব্যাকগ্রাউন্ড স্বয়ংক্রিয়ভাবে
          ট্রান্সপারেন্ট থাকবে।
        </p>
      </div>
    </ToolShell>
  );
}
