"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Download } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

export default function GraphicsFormatPage() {
  const [name, setName] = useState("মেহেদী হাসান");
  const [role, setRole] = useState("প্রোপ্রাইটর • রিভাস ডিজিটাল স্টুডিও");
  const [phone, setPhone] = useState("01700-000000");
  const [address, setAddress] = useState("মিরপুর-১০, ঢাকা-১২১৬");
  const [accent, setAccent] = useState("#10b981");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const drawCard = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    c.width = 1050;
    c.height = 600;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, 1050, 600);

    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 26, 600);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 54px sans-serif";
    ctx.fillText(name, 80, 190);

    ctx.fillStyle = accent;
    ctx.font = "bold 28px sans-serif";
    ctx.fillText(role, 80, 250);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "28px sans-serif";
    ctx.fillText(`মোবাইল: ${phone}`, 80, 390);
    ctx.fillText(`ঠিকানা: ${address}`, 80, 445);
  }, [name, role, phone, address, accent]);

  useEffect(() => {
    drawCard();
  }, [drawCard]);

  const downloadPng = () => {
    const c = canvasRef.current;
    if (!c) return;
    const link = document.createElement("a");
    link.download = "visiting-card.png";
    link.href = c.toDataURL("image/png");
    link.click();
  };

  return (
    <ToolShell
      title="Graphics & Visiting Card Format"
      bnSubtitle="ভিজিটিং কার্ড ও শপ গ্রাফিক্স টেমপ্লেট তৈরি (300 DPI PNG)"
      badge="Free • 3.5×2 inch"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Designation / Shop"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Address"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Accent Color
            </label>
            <input
              type="color"
              value={accent}
              onChange={(e) => setAccent(e.target.value)}
              className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-slate-200"
            />
          </div>
          <button
            onClick={downloadPng}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Download className="h-4 w-4" />
            Download Card PNG
          </button>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
          <canvas
            ref={canvasRef}
            className="mx-auto w-full max-w-xl rounded-xl border border-slate-200 shadow"
          />
        </div>
      </div>
    </ToolShell>
  );
}
