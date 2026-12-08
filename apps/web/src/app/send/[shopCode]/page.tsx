"use client";

import { useState, useEffect, use, Suspense } from "react";
import { Upload, CheckCircle2, FileText, Camera, CreditCard } from "lucide-react";

function CustomerSendInner({
  params,
}: {
  params: Promise<{ shopCode: string }>;
}) {
  const { shopCode } = use(params);
  const [shopName, setShopName] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [fileType, setFileType] = useState<"PHOTO" | "NID" | "DOCUMENT">("PHOTO");
  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [copies, setCopies] = useState(1);
  const [colorMode, setColorMode] = useState<"COLOR" | "BW">("COLOR");
  const [note, setNote] = useState("");
  const [uploading, setUploading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/qr-drop/upload?shopCode=${encodeURIComponent(shopCode)}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then((d) => setShopName(d.shopName))
      .catch(() => setNotFound(true));
  }, [shopCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("অনুগ্রহ করে একটি ছবি, NID বা PDF ফাইল সিলেক্ট করুন।");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("shopCode", shopCode);
      form.append("senderName", senderName || "Walk-in Customer");
      form.append("senderPhone", senderPhone);
      form.append("fileType", fileType);
      form.append("copies", String(copies));
      form.append("colorMode", colorMode);
      form.append("note", note);
      form.append("file", file);

      const res = await fetch("/api/qr-drop/upload", {
        method: "POST",
        body: form,
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error ?? "Upload failed");
        return;
      }
      setDone(true);
      setFile(null);
      setNote("");
    } catch {
      setError("নেটওয়ার্ক সমস্যা হয়েছে, আবার চেষ্টা করুন।");
    } finally {
      setUploading(false);
    }
  };

  if (notFound) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <h1 className="text-lg font-extrabold text-rose-600">
            দোকানের QR কোডটি সঠিক নয়
          </h1>
          <p className="mt-2 text-xs text-slate-500">
            অনুগ্রহ করে দোকানদারের সঠিক QR কোড আবার স্ক্যান করুন।
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#eefaf3] px-4 py-8">
      <div className="mx-auto max-w-md rounded-3xl border border-emerald-200 bg-white p-6 shadow-md">
        <div className="border-b border-slate-100 pb-4 text-center">
          <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
            QR ফাইল সেন্ড ({shopCode})
          </span>
          <h1 className="mt-2 text-xl font-extrabold text-slate-900">
            {shopName ?? "লোড হচ্ছে..."}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            আপনার ছবি, NID বা PDF ফাইল সরাসরি প্রিন্টের জন্য পাঠান
          </p>
        </div>

        {done ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
            <h2 className="mt-4 text-lg font-extrabold text-slate-900">
              ফাইল সফলভাবে পৌঁছে গেছে!
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              দোকানদার এখন ১-ক্লিকে আপনার ফাইলটি প্রিন্ট করতে পারবেন।
            </p>
            <button
              type="button"
              onClick={() => setDone(false)}
              className="mt-6 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              আরেকটি ফাইল পাঠান
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {/* File Type */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "PHOTO", label: "ছবি", icon: Camera },
                { id: "NID", label: "NID কার্ড", icon: CreditCard },
                { id: "DOCUMENT", label: "ফাইল/PDF", icon: FileText },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFileType(t.id as typeof fileType)}
                    className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs font-bold transition ${
                      fileType === t.id
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* File Picker */}
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 p-6 text-center hover:border-emerald-500">
              <Upload className="h-7 w-7 text-emerald-600" />
              <span className="mt-2 text-xs font-bold text-slate-800">
                {file ? file.name : "ছবি, NID বা PDF ফাইল সিলেক্ট করুন"}
              </span>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="hidden"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600">
                  কত কপি?
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={copies}
                  onChange={(e) => setCopies(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">
                  প্রিন্ট ধরন
                </label>
                <select
                  value={colorMode}
                  onChange={(e) =>
                    setColorMode(e.target.value as "COLOR" | "BW")
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="COLOR">রঙিন (Color)</option>
                  <option value="BW">সাদাকালো (B&amp;W)</option>
                </select>
              </div>
            </div>

            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="আপনার নাম (যেমন: করিম)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
            />
            <input
              type="text"
              value={senderPhone}
              onChange={(e) => setSenderPhone(e.target.value)}
              placeholder="মোবাইল নম্বর (ঐচ্ছিক)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
            />
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="কোনো নির্দেশনা (যেমন: পাসপোর্ট সাইজ / A4 প্রিন্ট)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
            />

            {error && (
              <p className="rounded-xl bg-rose-50 p-2.5 text-center text-xs font-semibold text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={uploading}
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow hover:bg-emerald-700 disabled:opacity-50"
            >
              {uploading ? "পাঠানো হচ্ছে..." : "দোকানে পাঠান →"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function CustomerSendPage({
  params,
}: {
  params: Promise<{ shopCode: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-slate-500">
          লোড হচ্ছে...
        </div>
      }
    >
      <CustomerSendInner params={params} />
    </Suspense>
  );
}
