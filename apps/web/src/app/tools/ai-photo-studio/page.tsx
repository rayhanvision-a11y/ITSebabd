"use client";

import { useState, useRef, useEffect } from "react";
import {
  Upload,
  RotateCcw,
  Columns2,
  Camera,
  Sparkles,
  Download,
  Printer,
  Coins,
  Clock,
  Palette,
  Check,
  Shirt,
  Settings,
} from "lucide-react";
import { PassportCropModal } from "@/components/PassportCropModal";
import { detectNeckAnchor, drawStudioDress } from "@/lib/studioDressOverlay";

const BG_SWATCHES = [
  { id: "white", label: "White", hex: "#ffffff" },
  { id: "ice", label: "Ice Blue", hex: "#e0f2fe" },
  { id: "royal", label: "Royal Blue", hex: "#2563eb" },
  { id: "sky", label: "Studio Blue", hex: "#0ea5e9" },
];

const DRESS_OPTIONS = [
  { id: "current", label: "বর্তমান পোশাক", badge: "none" },
  { id: "solid-shirt", label: "সলিড শার্ট", badge: "shirt" },
  { id: "check-shirt", label: "চেক শার্ট", badge: "shirt" },
  { id: "blazer", label: "ফরমাল ব্লেজার", badge: "suit" },
  { id: "tie-suit", label: "টাই ও স্যুট", badge: "suit" },
  { id: "panjabi", label: "পাঞ্জাবি", badge: "panjabi" },
  { id: "hijab", label: "হিজাব", badge: "hijab" },
  { id: "saree", label: "শাড়ি", badge: "saree" },
] as const;

function DressIcon({ id }: { id: string }) {
  switch (id) {
    case "current":
      return (
        <svg viewBox="0 0 32 32" className="h-7 w-7">
          <path d="M9 7l3-2h8l3 2 4 4-3 3-2-1v13H10V13l-2 1-3-3 4-4z" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
          <circle cx="16" cy="17" r="5.5" fill="none" stroke="#ef4444" strokeWidth="1.8" />
          <path d="M13.5 14.5l5 5M18.5 14.5l-5 5" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "solid-shirt":
      return (
        <svg viewBox="0 0 32 32" className="h-7 w-7">
          <path d="M9 7l3-2h8l3 2 4 4-3 3-2-1v13H10V13l-2 1-3-3 4-4z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.4" />
          <path d="M13 5l3 4 3-4" fill="none" stroke="#64748b" strokeWidth="1.4" />
        </svg>
      );
    case "check-shirt":
      return (
        <svg viewBox="0 0 32 32" className="h-7 w-7">
          <path d="M9 7l3-2h8l3 2 4 4-3 3-2-1v13H10V13l-2 1-3-3 4-4z" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="1.3" />
          <path d="M13 5l3 4 3-4" fill="#eff6ff" />
          <path d="M13 12v13M19 12v13M10 17h12M10 22h12" stroke="#93c5fd" strokeWidth="0.9" />
        </svg>
      );
    case "blazer":
      return (
        <svg viewBox="0 0 32 32" className="h-7 w-7">
          <path d="M9 7l3-2h8l3 2 4 5-3 3-2-1v12H10V14l-2 1-3-3 4-5z" fill="#1e293b" />
          <path d="M13 5l3 10 3-10z" fill="#f8fafc" />
        </svg>
      );
    case "tie-suit":
      return (
        <svg viewBox="0 0 32 32" className="h-7 w-7">
          <path d="M9 7l3-2h8l3 2 4 5-3 3-2-1v12H10V14l-2 1-3-3 4-5z" fill="#0f172a" />
          <path d="M13 5l3 11 3-11z" fill="#ffffff" />
          <path d="M15.2 7h1.6l.6 8-1.4 2-1.4-2z" fill="#dc2626" />
        </svg>
      );
    case "panjabi":
      return (
        <svg viewBox="0 0 32 32" className="h-7 w-7">
          <path d="M9 7l3-2h8l3 2 4 4-3 3-2-1v13H10V13l-2 1-3-3 4-4z" fill="#fef3c7" stroke="#d97706" strokeWidth="1.3" />
          <rect x="14.8" y="6" width="2.4" height="10" rx="1" fill="#f59e0b" />
        </svg>
      );
    case "hijab":
      return (
        <svg viewBox="0 0 32 32" className="h-7 w-7">
          <path d="M16 4c-5 0-8 4-8 10v11h16V14c0-6-3-10-8-10z" fill="#9f1239" />
          <ellipse cx="16" cy="12.5" rx="4" ry="4.5" fill="#fde68a" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 32 32" className="h-7 w-7">
          <path d="M9 7l3-2h8l3 2 4 4-3 3-2-1v13H10V13l-2 1-3-3 4-4z" fill="#ef4444" />
          <path d="M11 7l10 19H16L9 11z" fill="#f59e0b" />
        </svg>
      );
  }
}

const INSTRUCTION_EMOJIS: Record<string, string> = {
  "সৌন্দর্য বৃদ্ধি": "✨",
  "ত্বক মসৃণ": "😊",
  "স্টুডিও লাইট": "📸",
  "মাথা সোজা": "🧘",
  "চুল পরিপাটি": "💇",
  "চশমা বাদ": "👓",
  "তৈলাক্ত ত্বক দূর": "💧",
  "টুপি/ক্যাপ বাদ": "🧢",
  "জামার বোতাম বন্ধ করো": "👔",
};

const INSTRUCTIONS = [
  "সৌন্দর্য বৃদ্ধি",
  "ত্বক মসৃণ",
  "স্টুডিও লাইট",
  "মাথা সোজা",
  "চুল পরিপাটি",
  "চশমা বাদ",
  "তৈলাক্ত ত্বক দূর",
  "টুপি/ক্যাপ বাদ",
  "জামার বোতাম বন্ধ করো",
];

interface HistoryItem {
  id: string;
  url: string;
  label: string;
  time: string;
}

export default function AiPhotoStudioPage() {
  const [file, setFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [bgColor, setBgColor] = useState("#ffffff");
  const [dress, setDress] = useState<string>("current");
  const [selectedOpts, setSelectedOpts] = useState<string[]>([
    "সৌন্দর্য বৃদ্ধি",
    "স্টুডিও লাইট",
  ]);
  const [customPrompt, setCustomPrompt] = useState("");
  const [tiltDeg, setTiltDeg] = useState(0);
  const [shiftX, setShiftX] = useState(0);
  const [zoomScale, setZoomScale] = useState(1.05);
  const [compareMode, setCompareMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [credits, setCredits] = useState<number>(10);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [pendingCropUrl, setPendingCropUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d?.user?.credits === "number") {
          setCredits(d.user.credits);
        }
      })
      .catch(() => { });
  }, []);

  const toggleOpt = (opt: string) => {
    setSelectedOpts((prev) =>
      prev.includes(opt) ? prev.filter((x) => x !== opt) : [...prev, opt]
    );
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setPendingCropUrl(URL.createObjectURL(f));
    e.target.value = "";
  };

  const renderClientStudioPhoto = (
    srcUrl: string,
    overrideTilt = tiltDeg,
    overrideShiftX = shiftX,
    overrideZoom = zoomScale
  ): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        // Passport 40x50mm at 300 DPI => 472 x 591 px
        const w = 472;
        const h = 591;
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(srcUrl);

        // Compute alpha bounding box of person so they are auto-centered horizontally
        let autoOffsetX = 0;
        const probe = document.createElement("canvas");
        const pw = 120;
        const ph = Math.max(1, Math.round((120 * img.height) / img.width));
        probe.width = pw;
        probe.height = ph;
        const pCtx = probe.getContext("2d");
        if (pCtx) {
          pCtx.drawImage(img, 0, 0, pw, ph);
          const pData = pCtx.getImageData(0, 0, pw, ph).data;
          let sumX = 0;
          let count = 0;
          // Focus on upper 55% (head & shoulders) for centering
          for (let y = 0; y < Math.round(ph * 0.55); y++) {
            for (let x = 0; x < pw; x++) {
              if (pData[(y * pw + x) * 4 + 3] > 40) {
                sumX += x;
                count++;
              }
            }
          }
          if (count > 20) {
            const subjectCenterRatio = sumX / count / pw;
            autoOffsetX = (0.5 - subjectCenterRatio) * w;
          }
        }

        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, w, h);

        const hasLight = selectedOpts.includes("স্টুডিও লাইট");
        const hasBeauty = selectedOpts.includes("সৌন্দর্য বৃদ্ধি");
        const hasSmooth = selectedOpts.includes("ত্বক মসৃণ");

        ctx.save();
        const bright = 100 + (hasLight ? 8 : 0) + (hasBeauty ? 4 : 0);
        const cont = 100 + (hasLight ? 8 : 0);
        const sat = 100 + (hasBeauty ? 8 : 0);
        const blur = hasSmooth ? "blur(0.4px)" : "";
        ctx.filter = `brightness(${bright}%) contrast(${cont}%) saturate(${sat}%) ${blur}`.trim();

        const scale = Math.max(w / img.width, h / img.height) * overrideZoom;
        const dw = img.width * scale;
        const dh = img.height * scale;

        // Apply auto-centering + user's fine tilt & X shift
        ctx.translate(w / 2 + autoOffsetX + overrideShiftX, h / 2);
        ctx.rotate((overrideTilt * Math.PI) / 180);
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();

        // Draw realistic local dress overlay anchored to detected neck/shoulders
        if (dress !== "current") {
          const maskCanvas = document.createElement("canvas");
          maskCanvas.width = w;
          maskCanvas.height = h;
          const mCtx = maskCanvas.getContext("2d");
          if (mCtx) {
            mCtx.translate(w / 2 + autoOffsetX + overrideShiftX, h / 2);
            mCtx.rotate((overrideTilt * Math.PI) / 180);
            mCtx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
            const { neckX, collarY, shoulderW } = detectNeckAnchor(mCtx, w, h);
            drawStudioDress(ctx, dress, w, h, neckX, collarY, shoulderW);
          }
        }

        resolve(canvas.toDataURL("image/png"));
      };
      img.src = srcUrl;
    });
  };

  // Re-render instantly when user adjusts tilt/shift/zoom/bgColor/dress on an already cut-out photo
  useEffect(() => {
    if (!cutoutUrl || !resultUrl) return;
    renderClientStudioPhoto(cutoutUrl, tiltDeg, shiftX, zoomScale).then(
      setResultUrl
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tiltDeg, shiftX, zoomScale, bgColor, dress]);

  const handleGenerate = async () => {
    if (!file || !originalUrl) {
      fileInputRef.current?.click();
      return;
    }
    setLoading(true);
    setStatusMsg(null);
    setProgressText("AI মডেল লোড হচ্ছে...");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("bg_color", bgColor);
      form.append("dress", dress);
      form.append("options", JSON.stringify(selectedOpts));
      form.append("custom_prompt", customPrompt);

      const res = await fetch("/api/ai/photo-studio", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error ?? "Failed to generate photo");
        return;
      }

      if (typeof data.remainingCredits === "number") {
        setCredits(data.remainingCredits);
      }

      let finalUrl: string;
      if (data.mode === "ai-backend" && data.imageDataUrl) {
        finalUrl = data.imageDataUrl;
      } else {
        let activeCutout = cutoutUrl;
        if (!activeCutout) {
          setProgressText("AI ব্যাকগ্রাউন্ড রিমুভ হচ্ছে (প্রথমবার একটু সময় নিতে পারে)...");
          const { removeBackground } = await import("@imgly/background-removal");
          const cutoutBlob = await removeBackground(originalUrl);
          activeCutout = URL.createObjectURL(cutoutBlob);
          setCutoutUrl(activeCutout);
        }
        setProgressText("স্টুডিও ব্যাকগ্রাউন্ড ও লাইটিং অ্যাপ্লাই হচ্ছে...");
        finalUrl = await renderClientStudioPhoto(activeCutout);
      }

      setResultUrl(finalUrl);
      const dressLabel =
        DRESS_OPTIONS.find((d) => d.id === dress)?.label ?? "স্টুডিও ফটো";
      setHistory((prev) =>
        [
          {
            id: Date.now().toString(),
            url: finalUrl,
            label: dressLabel,
            time: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
          },
          ...prev,
        ].slice(0, 15)
      );
    } catch (err) {
      console.error(err);
      setStatusMsg("AI প্রসেসিংয়ে সমস্যা হয়েছে, অনুগ্রহ করে আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
      setProgressText(null);
    }
  };

  const downloadResult = () => {
    const target = resultUrl ?? originalUrl;
    if (!target) return;
    const link = document.createElement("a");
    link.download = "ai-studio-passport.png";
    link.href = target;
    link.click();
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#e8f7ee] p-4 sm:p-6">
      <div className="mx-auto grid max-w-[1440px] gap-5 lg:grid-cols-12">
        {/* LEFT PANEL: Controls */}
        <aside className="no-print space-y-5 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm lg:col-span-3">
          {/* Background Color */}
          <div>
            <h2 className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              ব্যাকগ্রাউন্ড কালার
            </h2>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {BG_SWATCHES.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => setBgColor(sw.hex)}
                  style={{ backgroundColor: sw.hex }}
                  className={`relative flex h-11 items-center justify-center rounded-xl border-2 transition ${bgColor === sw.hex
                    ? "border-emerald-600 ring-2 ring-emerald-500/20"
                    : "border-slate-200"
                    }`}
                  title={sw.label}
                >
                  {bgColor === sw.hex && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              ))}
              <label
                className="flex h-11 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-500 hover:border-emerald-400"
                title="Custom Color"
              >
                <Palette className="h-4 w-4" />
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          {/* Dress Type */}
          <div>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                <Shirt className="h-3.5 w-3.5 text-indigo-600" />
                পোশাকের ধরন
                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  {DRESS_OPTIONS.length}
                </span>
              </h2>
              <Settings className="h-3.5 w-3.5 text-slate-400" />
            </div>

            <div className="mt-2.5 grid grid-cols-4 gap-2">
              {DRESS_OPTIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDress(d.id)}
                  className={`relative flex flex-col items-center justify-center rounded-xl border p-2 text-center transition ${dress === d.id
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                    }`}
                >
                  {dress === d.id && (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-600" />
                  )}
                  <DressIcon id={d.id} />
                  <span className="mt-1 text-[10px] font-bold leading-tight">
                    {d.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Other Instructions */}
          <div>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                অন্যান্য নির্দেশনা (যদি থাকে)
                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  {INSTRUCTIONS.length}
                </span>
              </h2>
              <Settings className="h-3.5 w-3.5 text-slate-400" />
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
              {INSTRUCTIONS.map((opt) => {
                const active = selectedOpts.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleOpt(opt)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center text-[10px] font-bold leading-tight transition ${active
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                  >
                    <span className="text-sm">{INSTRUCTION_EMOJIS[opt]}</span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Instruction */}
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">কাস্টম নির্দেশনা</span>
              <span className="text-[11px] text-slate-400">
                {customPrompt.length}/50
              </span>
            </div>
            <input
              type="text"
              maxLength={50}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="যেমন: মুখে হালকা হাসি দাও, ইত্যাদি"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {statusMsg && (
            <p className="rounded-xl bg-rose-50 p-2.5 text-center text-xs font-semibold text-rose-700">
              {statusMsg}
            </p>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? "তৈরি হচ্ছে..." : "ছবি তৈরি করুন (2 AI Coin)"}
          </button>
          {progressText && (
            <p className="text-center text-[11px] font-semibold text-emerald-700">
              {progressText}
            </p>
          )}
        </aside>

        {/* CENTER PANEL: Preview Canvas */}
        <section className="flex flex-col justify-between rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm lg:col-span-6">
          <div className="no-print flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              প্রিভিউ ক্যানভাস
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                আপলোড
              </button>
              <button
                type="button"
                onClick={() => {
                  setResultUrl(null);
                  setCompareMode(false);
                }}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                title="Reset"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCompareMode((c) => !c)}
                className={`rounded-xl border p-2 ${compareMode
                  ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                title="Compare Before / After"
              >
                <Columns2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUpload}
            className="hidden"
          />

          <div className="my-6 flex flex-1 items-center justify-center">
            {!originalUrl ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="flex h-[380px] w-72 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 text-center transition hover:border-emerald-400"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-200/70 text-slate-500">
                  <Camera className="h-6 w-6" />
                </div>
                <p className="mt-4 text-sm font-extrabold text-slate-800">
                  ছবি নির্বাচন করুন
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  পাসপোর্ট সাইজ ছবি তৈরি করতে আপনার ফটো আপলোড করুন
                </p>
                <span className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm">
                  <Upload className="h-3.5 w-3.5" />
                  ছবি আপলোড করুন
                </span>
              </div>
            ) : compareMode && resultUrl ? (
              <div className="grid w-full max-w-lg grid-cols-2 gap-4">
                <div className="text-center">
                  <p className="mb-1.5 text-[11px] font-bold text-slate-500">
                    আগের ছবি
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={originalUrl}
                    alt="Original"
                    className="mx-auto h-72 w-full rounded-xl border border-slate-200 object-cover"
                  />
                </div>
                <div className="text-center">
                  <p className="mb-1.5 text-[11px] font-bold text-emerald-600">
                    তৈরিকৃত ছবি
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resultUrl}
                    alt="Result"
                    className="mx-auto h-72 w-full rounded-xl border border-emerald-300 object-cover"
                  />
                </div>
              </div>
            ) : (
              <div className="text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resultUrl ?? originalUrl}
                  alt="Preview"
                  className="mx-auto max-h-[420px] rounded-2xl border border-slate-200 object-contain shadow"
                />
              </div>
            )}
          </div>

          <div className="no-print space-y-2.5 text-center">
            {resultUrl && (
              <div className="mx-auto grid max-w-lg grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left">
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <span>সোজা করুন (Tilt)</span>
                    <span>{tiltDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={-25}
                    max={25}
                    step={0.5}
                    value={tiltDeg}
                    onChange={(e) => setTiltDeg(Number(e.target.value))}
                    className="mt-1 w-full accent-emerald-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <span>ডান / বাম (Center)</span>
                    <span>{shiftX}px</span>
                  </div>
                  <input
                    type="range"
                    min={-120}
                    max={120}
                    step={2}
                    value={shiftX}
                    onChange={(e) => setShiftX(Number(e.target.value))}
                    className="mt-1 w-full accent-emerald-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <span>জুম (Zoom)</span>
                    <span>{zoomScale.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.9}
                    max={1.6}
                    step={0.02}
                    value={zoomScale}
                    onChange={(e) => setZoomScale(Number(e.target.value))}
                    className="mt-1 w-full accent-emerald-600"
                  />
                </div>
              </div>
            )}
            <span className="inline-block rounded-full border border-slate-200 bg-slate-50 px-4 py-1 text-[11px] font-semibold text-slate-500">
              পরিমাপ: ৪০ × ৫০ মিমি
            </span>
          </div>
        </section>

        {/* RIGHT PANEL: Balance, History, Download & Print */}
        <aside className="no-print flex flex-col justify-between gap-4 lg:col-span-3">
          <div className="space-y-4">
            {/* AI Coin Balance */}
            <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Coins className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900">
                    AI কয়েন ব্যালেন্স
                  </p>
                  <p className="text-[11px] text-slate-400">
                    প্রতি ছবিতে ২ কয়েন
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-700">
                {credits} কয়েন
              </span>
            </div>

            {/* Work History */}
            <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                  <Clock className="h-4 w-4 text-emerald-600" />
                  কাজের হিস্টোরি ({history.length}/15)
                </span>
              </div>

              {history.length === 0 ? (
                <div className="flex h-56 flex-col items-center justify-center text-center text-xs text-slate-400">
                  <p className="font-semibold text-slate-500">
                    কোনো আগের কাজ নেই
                  </p>
                  <p className="mt-1 text-[11px]">
                    আপলোড ও জেনারেট করা ছবি এখানে থাকবে
                  </p>
                </div>
              ) : (
                <div className="mt-3 grid max-h-64 grid-cols-3 gap-2 overflow-y-auto">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setResultUrl(item.url)}
                      className="overflow-hidden rounded-lg border border-slate-200 hover:border-emerald-500"
                      title={`${item.label} • ${item.time}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={item.label}
                        className="h-20 w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Download & Print */}
          <div className="space-y-2.5 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
            <button
              type="button"
              disabled={!originalUrl}
              onClick={downloadResult}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-xs font-bold text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400"
            >
              <Download className="h-4 w-4" />
              ছবি ডাউনলোড করুন
            </button>
            <button
              type="button"
              disabled={!originalUrl}
              onClick={() => window.print()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Printer className="h-4 w-4" />
              প্রিন্ট করুন
            </button>
          </div>
        </aside>
      </div>

      {pendingCropUrl && (
        <PassportCropModal
          imageUrl={pendingCropUrl}
          onCancel={() => setPendingCropUrl(null)}
          onConfirm={(croppedUrl, croppedFile) => {
            setOriginalUrl(croppedUrl);
            setCutoutUrl(null);
            setTiltDeg(0);
            setShiftX(0);
            setFile(croppedFile);
            setResultUrl(null);
            setStatusMsg(null);
            setPendingCropUrl(null);
          }}
        />
      )}
    </div>
  );
}
