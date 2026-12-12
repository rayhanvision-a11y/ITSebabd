"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  QrCode,
  Printer,
  Download,
  Trash2,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
  FileText,
  LogIn,
} from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

interface DropItem {
  id: string;
  senderName: string;
  senderPhone: string | null;
  fileType: string;
  fileName: string;
  mimeType: string;
  fileUrl: string;
  copies: number;
  colorMode: string;
  note: string | null;
  printed: boolean;
  createdAt: string;
}

export default function QrPrintInboxPage() {
  const router = useRouter();
  const sendToTool = (item: DropItem, path: string) => {
    try {
      sessionStorage.setItem(
        "itsebabd_qr_transfer",
        JSON.stringify({
          url: item.fileUrl,
          name: item.fileName,
          mimeType: item.mimeType,
        })
      );
    } catch {
      // ignore storage errors
    }
    router.push(path);
  };
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [shopName, setShopName] = useState("");
  const [shopCode, setShopCode] = useState("");
  const [drops, setDrops] = useState<DropItem[]>([]);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [printPosterMode, setPrintPosterMode] = useState(false);
  const prevCountRef = useRef<number>(0);

  const playChime = () => {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch {
      // AudioContext blocked until user interaction
    }
  };

  const fetchInbox = useCallback(async () => {
    const res = await fetch("/api/qr-drop/inbox");
    if (res.status === 401) {
      setAuthorized(false);
      return;
    }
    if (!res.ok) return;
    const data = await res.json();
    setAuthorized(true);
    setShopName(data.shopName);
    setShopCode(data.shopCode);

    const nextDrops: DropItem[] = data.drops ?? [];
    if (prevCountRef.current > 0 && nextDrops.length > prevCountRef.current) {
      playChime();
    }
    prevCountRef.current = nextDrops.length;
    setDrops(nextDrops);
  }, []);

  useEffect(() => {
    const init = setTimeout(() => {
      void fetchInbox();
    }, 0);
    const timer = setInterval(fetchInbox, 5000);
    return () => {
      clearTimeout(init);
      clearInterval(timer);
    };
  }, [fetchInbox]);

  const uploadUrl =
    typeof window !== "undefined" && shopCode
      ? `${window.location.origin}/send/${shopCode}`
      : "";

  useEffect(() => {
    if (!uploadUrl) return;
    QRCode.toDataURL(uploadUrl, { width: 320, margin: 2 }).then(setQrDataUrl);
  }, [uploadUrl]);

  const handleOneClickPrint = async (item: DropItem) => {
    await fetch("/api/qr-drop/inbox", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id }),
    });
    setDrops((prev) =>
      prev.map((d) => (d.id === item.id ? { ...d, printed: true } : d))
    );

    const win = window.open("", "_blank");
    if (!win) return;
    if (item.mimeType.includes("pdf")) {
      win.location.href = item.fileUrl;
    } else {
      win.document.write(
        `<html><body style="margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;"><img src="${item.fileUrl}" style="max-width:100%;max-height:100vh;object-fit:contain;" onload="window.print()" /></body></html>`
      );
      win.document.close();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/qr-drop/inbox?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setDrops((prev) => prev.filter((d) => d.id !== id));
    }
  };

  const handlePrintPoster = () => {
    setPrintPosterMode(true);
    setTimeout(() => {
      window.print();
      setPrintPosterMode(false);
    }, 150);
  };

  if (authorized === false) {
    return (
      <ToolShell
        title="QR Print Inbox"
        bnSubtitle="কাস্টমারদের কাছ থেকে QR কোডের মাধ্যমে ছবি, NID ও PDF গ্রহণ ও ১-ক্লিক প্রিন্ট"
        badge="Shop Feature"
      >
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <QrCode className="mx-auto h-12 w-12 text-emerald-600" />
          <h2 className="mt-4 text-lg font-extrabold text-slate-900">
            দোকানের QR কোড পেতে সাইন ইন করুন
          </h2>
          <p className="mt-2 text-xs text-slate-500">
            প্রতিটি অ্যাকাউন্টের জন্য আলাদা স্থায়ী QR কোড ও প্রিন্ট ইনবক্স রয়েছে।
          </p>
          <Link
            href="/login"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <LogIn className="h-4 w-4" />
            Sign In / Register
          </Link>
        </div>
      </ToolShell>
    );
  }

  return (
    <ToolShell
      title="QR Print Inbox (কাস্টমার ফাইল ড্রপ)"
      bnSubtitle="কাস্টমার QR স্ক্যান করে ছবি, NID ও PDF পাঠাবে — আপনি ১-ক্লিকে প্রিন্ট করবেন"
      badge={`Shop Code: ${shopCode || "..."}`}
    >
      <div className="no-print grid gap-6 lg:grid-cols-12">
        {/* Left: Shop QR Card */}
        <aside className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm lg:col-span-4">
          <h2 className="text-sm font-extrabold text-slate-900">
            {shopName} — Shop QR Code
          </h2>
          <p className="text-xs text-slate-500">
            এই QR কোডটি প্রিন্ট করে দোকানের টেবিলে রাখুন
          </p>

          {qrDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt="Shop QR Code"
              className="mx-auto h-56 w-56 rounded-2xl border border-slate-200 p-2 shadow-sm"
            />
          )}

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
            <span className="truncate flex-1">{uploadUrl}</span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(uploadUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 1200);
              }}
              className="shrink-0 font-bold text-emerald-700"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handlePrintPoster}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Printer className="h-4 w-4" />
              স্ট্যান্ডি প্রিন্ট
            </button>
            <Link
              href={`/send/${shopCode}`}
              target="_blank"
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              টেস্ট পেজ
            </Link>
          </div>
        </aside>

        {/* Right: Live Print Queue Inbox */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                লাইভ প্রিন্ট ইনবক্স ({drops.length})
              </h2>
              <p className="text-[11px] text-slate-400">
                প্রতি ৫ সেকেন্ডে অটো রিফ্রেশ হয়
              </p>
            </div>
            <button
              type="button"
              onClick={fetchInbox}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>

          {drops.length === 0 ? (
            <div className="flex h-72 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-center text-xs text-slate-400">
              <QrCode className="mb-2 h-8 w-8 text-slate-300" />
              কোনো ফাইল এখনো আসেনি। কাস্টমার QR স্ক্যান করে পাঠালে এখানে দেখাবে।
            </div>
          ) : (
            <div className="space-y-3">
              {drops.map((item) => {
                const isImg = item.mimeType.startsWith("image/");
                return (
                  <div
                    key={item.id}
                    className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 ${
                      item.printed
                        ? "border-slate-200 bg-slate-50/70"
                        : "border-emerald-200 bg-emerald-50/30"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      {isImg ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.fileUrl}
                          alt={item.fileName}
                          className="h-16 w-16 rounded-lg border border-slate-200 bg-white object-cover"
                        />
                      ) : (
                        <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-slate-200 bg-white text-rose-600">
                          <FileText className="h-7 w-7" />
                        </div>
                      )}

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-slate-900">
                            {item.senderName}
                          </span>
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                            {item.fileType}
                          </span>
                          {item.printed && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              Printed
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.fileName} •{" "}
                          <strong>{item.copies} কপি</strong> (
                          {item.colorMode === "BW" ? "সাদাকালো" : "রঙিন"})
                        </p>
                        {item.note && (
                          <p className="mt-0.5 text-xs font-medium text-amber-700">
                            নোট: {item.note}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {isImg && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              sendToTool(item, "/tools/id-card-layout")
                            }
                            className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                          >
                            → NID Print
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              sendToTool(item, "/tools/document-scan")
                            }
                            className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                          >
                            → A4 Print
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              sendToTool(item, "/tools/bulk-passport")
                            }
                            className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] font-bold text-sky-700 hover:bg-sky-100"
                          >
                            → Passport
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOneClickPrint(item)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        প্রিন্ট করুন
                      </button>
                      <a
                        href={item.fileUrl}
                        download={item.fileName}
                        className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50"
                        title="Download"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="rounded-xl border border-rose-200 bg-white p-2 text-rose-600 hover:bg-rose-50"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Printable Desk Standee Poster */}
      {printPosterMode && qrDataUrl && (
        <div className="hidden print:flex print:flex-col print:items-center print:justify-center print:py-16 print:text-center">
          <div className="rounded-3xl border-4 border-emerald-700 p-10">
            <h1 className="text-3xl font-extrabold text-slate-900">
              {shopName}
            </h1>
            <p className="mt-2 text-lg font-bold text-emerald-700">
              ছবি, NID বা PDF ফাইল পাঠাতে স্ক্যান করুন
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt="Desk QR"
              className="mx-auto my-6 h-72 w-72"
            />
            <p className="text-sm font-semibold text-slate-600">
              কোড: {shopCode}
            </p>
          </div>
        </div>
      )}
    </ToolShell>
  );
}
