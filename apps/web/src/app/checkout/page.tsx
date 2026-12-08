"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Copy, Check, CheckCircle2, QrCode, ArrowLeft } from "lucide-react";

const PLAN_MAP: Record<
  string,
  { name: string; duration: string; priceBn: string; amount: number }
> = {
  "plan-1m": { name: "প্রাথমিক", duration: "১ মাস", priceBn: "৯৯", amount: 99 },
  "plan-3m": { name: "জনপ্রিয়", duration: "৩ মাস", priceBn: "২০০", amount: 200 },
  "plan-6m": { name: "প্রচেষ্টা", duration: "৬ মাস", priceBn: "৩০০", amount: 300 },
  "plan-12m": { name: "উদ্যম", duration: "১২ মাস", priceBn: "৫০০", amount: 500 },
};

const PAYMENT_NUMBER = "01770292706";

function CheckoutFormInner() {
  const searchParams = useSearchParams();
  const planId = searchParams.get("plan") ?? "plan-1m";
  const plan = PLAN_MAP[planId] ?? PLAN_MAP["plan-1m"];

  const [method, setMethod] = useState<"BANGLA_QR" | "BKASH" | "NAGAD">(
    "BANGLA_QR"
  );
  const [senderNumber, setSenderNumber] = useState("");
  const [trxId, setTrxId] = useState("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const copyNumber = () => {
    navigator.clipboard.writeText(PAYMENT_NUMBER);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          paymentMethod: method,
          senderNumber,
          trxId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "পেমেন্ট সাবমিট ব্যর্থ হয়েছে");
        return;
      }
      setSuccessMsg(data.message);
    } catch {
      setError("নেটওয়ার্ক সমস্যা হয়েছে, আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#f2fbf6] px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/pricing"
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          প্যাকেজ তালিকায় ফিরে যান
        </Link>

        <div className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8">
          <div className="text-center">
            <h1 className="text-2xl font-black text-slate-900">
              নিরাপদ পেমেন্ট ফর্ম
            </h1>
            <p className="mt-1 text-xs font-medium text-slate-500">
              মেম্বারশিপ সাবস্ক্রিপশন
            </p>
          </div>

          <div className="my-5 border-t border-slate-100" />

          {/* Selected Package Summary */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3.5">
            <div>
              <p className="text-sm font-extrabold text-slate-900">
                {plan.name}
              </p>
              <p className="text-xs text-slate-500">{plan.duration}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium text-slate-400">
                পরিশোধযোগ্য
              </p>
              <p className="text-lg font-black text-slate-900">
                ৳ {plan.priceBn}
              </p>
            </div>
          </div>

          {successMsg ? (
            <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h2 className="mt-3 text-base font-extrabold text-slate-900">
                পেমেন্ট রিকোয়েস্ট জমা হয়েছে!
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {successMsg}
              </p>
              <Link
                href="/"
                className="mt-5 inline-block rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                হোম পেজে যান
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {/* Method Tabs */}
              <div>
                <p className="mb-2 text-xs font-bold text-slate-700">
                  পেমেন্ট মেথড নির্বাচন করুন
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMethod("BANGLA_QR")}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 py-2.5 text-[11px] font-extrabold transition ${
                      method === "BANGLA_QR"
                        ? "border-emerald-600 bg-emerald-50/70 text-emerald-700"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <QrCode className="h-5 w-5 text-emerald-600" />
                    <span>BANGLA QR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMethod("BKASH")}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 py-2.5 text-[11px] font-extrabold transition ${
                      method === "BKASH"
                        ? "border-[#e2136e] bg-pink-50 text-[#e2136e]"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-[#e2136e] text-[10px] font-black text-white">
                      b
                    </span>
                    <span>BKASH</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMethod("NAGAD")}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 py-2.5 text-[11px] font-extrabold transition ${
                      method === "NAGAD"
                        ? "border-orange-500 bg-orange-50 text-orange-600"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-orange-500 text-[10px] font-black text-white">
                      ন
                    </span>
                    <span>NAGAD</span>
                  </button>
                </div>
              </div>

              {/* Method Details Box */}
              {method === "BANGLA_QR" && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-center">
                  <p className="text-sm font-extrabold text-emerald-800">
                    ITSebaBD — Bangla QR
                  </p>
                  <div className="mx-auto my-3 w-72 overflow-hidden rounded-2xl border border-emerald-200 bg-white p-2 shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/payment-qr.jpg"
                      alt="Bangla QR Payment"
                      className="h-auto w-full rounded-xl object-contain"
                    />
                  </div>
                  <p className="text-xs font-medium text-emerald-900">
                    QR কোড স্ক্যান করে পেমেন্ট করে নিচের বক্সে নম্বর অথবা
                    ট্রানজেকশন আইডি দিন
                  </p>
                </div>
              )}

              {method === "BKASH" && (
                <div className="rounded-2xl border border-pink-200 bg-pink-50/70 p-4 text-center">
                  <p className="text-sm font-extrabold text-[#e2136e]">
                    ITSebaBD — bKash
                  </p>
                  <div className="mt-3 flex items-center justify-between rounded-xl border border-pink-200 bg-white px-3.5 py-2.5">
                    <div className="text-left">
                      <span className="text-sm font-extrabold text-slate-900">
                        {PAYMENT_NUMBER}
                      </span>
                      <span className="ml-1.5 text-xs text-slate-500">
                        (Personal)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={copyNumber}
                      className="inline-flex items-center gap-1 rounded-lg border border-pink-200 bg-pink-50 px-2.5 py-1 text-xs font-bold text-[#e2136e] hover:bg-pink-100"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      কপি
                    </button>
                  </div>
                  <div className="mx-auto my-3 w-64 overflow-hidden rounded-2xl border border-pink-200 bg-white p-2 shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/payment-qr.jpg"
                      alt="bKash QR"
                      className="h-auto w-full rounded-xl object-contain"
                    />
                  </div>
                  <p className="text-[11px] font-medium text-pink-900">
                    * উপরোক্ত নম্বরে টাকা Send Money করে ট্রানজেকশন আইডি
                    (TrxID) নিচে ইনপুট দিন।
                  </p>
                </div>
              )}

              {method === "NAGAD" && (
                <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-4 text-center">
                  <p className="text-sm font-extrabold text-orange-600">
                    ITSebaBD — Nagad
                  </p>
                  <div className="mt-3 flex items-center justify-between rounded-xl border border-orange-200 bg-white px-3.5 py-2.5">
                    <div className="text-left">
                      <span className="text-sm font-extrabold text-slate-900">
                        {PAYMENT_NUMBER}
                      </span>
                      <span className="ml-1.5 text-xs text-slate-500">
                        (Personal)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={copyNumber}
                      className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-600 hover:bg-orange-100"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      কপি
                    </button>
                  </div>
                  <p className="mt-3 text-[11px] font-medium text-orange-900">
                    * উপরোক্ত নম্বরে টাকা Send Money করে ট্রানজেকশন আইডি
                    (TrxID) নিচে ইনপুট দিন।
                  </p>
                </div>
              )}

              {/* Sender Number & TrxID */}
              <div>
                <div className="flex justify-between text-xs">
                  <label className="font-bold text-slate-700">
                    আপনার প্রেরক নম্বর (১১ ডিজিট)
                  </label>
                  <span className="text-[11px] text-slate-400">(ঐচ্ছিক)</span>
                </div>
                <input
                  type="text"
                  value={senderNumber}
                  onChange={(e) => setSenderNumber(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label className="font-bold text-slate-700">
                    ট্রানজেকশন আইডি
                  </label>
                  <span className="text-[11px] text-slate-400">(ঐচ্ছিক)</span>
                </div>
                <input
                  type="text"
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  placeholder="যেমন: BLG74H3X9K"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {error && (
                <p className="rounded-xl bg-rose-50 p-2.5 text-center text-xs font-semibold text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full rounded-xl py-3.5 text-sm font-extrabold text-white shadow-md transition disabled:opacity-50 ${
                  method === "BKASH"
                    ? "bg-[#e2136e] hover:bg-[#c81061]"
                    : method === "NAGAD"
                    ? "bg-orange-500 hover:bg-orange-600"
                    : "bg-emerald-700 hover:bg-emerald-800"
                }`}
              >
                {loading ? "সাবমিট হচ্ছে..." : "পেমেন্ট সাবমিট করুন"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-slate-500">
          লোড হচ্ছে...
        </div>
      }
    >
      <CheckoutFormInner />
    </Suspense>
  );
}
