"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, XCircle, Briefcase, Sparkles } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toBn(n: number | string) {
  return String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

function calculateExactAge(dobStr: string, targetStr: string) {
  const dob = new Date(dobStr);
  const target = new Date(targetStr);
  if (Number.isNaN(dob.getTime()) || Number.isNaN(target.getTime()) || target < dob) {
    return null;
  }

  let years = target.getFullYear() - dob.getFullYear();
  let months = target.getMonth() - dob.getMonth();
  let days = target.getDate() - dob.getDate();

  if (days < 0) {
    const prevMonthLastDay = new Date(
      target.getFullYear(),
      target.getMonth(),
      0
    ).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const totalDays = Math.floor(
    (target.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24)
  );
  const exactYears = years + months / 12 + days / 365.25;

  return { years, months, days, totalDays, exactYears };
}

export default function AgeCalculatorPage() {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [dob, setDob] = useState("1999-06-15");
  const [targetDate, setTargetDate] = useState(todayIso);

  const result = useMemo(
    () => calculateExactAge(dob, targetDate),
    [dob, targetDate]
  );

  const checks = useMemo(() => {
    if (!result) return [];
    const y = result.exactYears;
    return [
      {
        title: "সরকারি চাকরি (সাধারণ কোটা — ১৮ থেকে ৩২ বছর)",
        eligible: y >= 18 && y <= 32,
        note:
          y < 18
            ? "বয়স ১৮ বছরের কম"
            : y <= 32
            ? "নতুন সরকারি গেজেট অনুযায়ী আবেদন যোগ্য"
            : "৩২ বছর অতিক্রম করেছে",
      },
      {
        title: "পুরাতন সার্কুলার (১৮ থেকে ৩০ বছর সীমা)",
        eligible: y >= 18 && y <= 30,
        note: y >= 18 && y <= 30 ? "৩০ বছর সীমার মধ্যে আছে" : "৩০ বছর সীমার বাইরে",
      },
      {
        title: "বিভাগীয় প্রার্থী (Departmental — সর্বোচ্চ ৪০ বছর)",
        eligible: y >= 18 && y <= 40,
        note: y >= 18 && y <= 40 ? "বিভাগীয় কোটায় যোগ্য" : "৪০ বছর অতিক্রম করেছে",
      },
    ];
  }, [result]);

  return (
    <ToolShell
      title="সরকারি চাকরির বয়স ক্যালকুলেটর (Age & Quota Checker)"
      bnSubtitle="জন্মতারিখ ও সার্কুলারের তারিখ দিয়ে নিখুঁত বয়স (বছর, মাস, দিন) ও চাকরির আবেদন যোগ্যতা যাচাই করুন"
      badge="BD Govt Jobs • ১৮–৩২ বছর চেকার"
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                জন্মতারিখ (Date of Birth)
              </label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                <Calendar className="h-3.5 w-3.5 text-indigo-600" />
                সার্কুলারের তারিখ / আজকের তারিখ
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {result ? (
            <div className="mt-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 p-5 text-white shadow-md">
              <p className="text-xs font-semibold text-emerald-100">
                আপনার নিখুঁত বয়স:
              </p>
              <div className="mt-2 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-white/15 p-3">
                  <p className="text-2xl font-extrabold">{toBn(result.years)}</p>
                  <p className="text-xs text-emerald-100">বছর (Years)</p>
                </div>
                <div className="rounded-xl bg-white/15 p-3">
                  <p className="text-2xl font-extrabold">{toBn(result.months)}</p>
                  <p className="text-xs text-emerald-100">মাস (Months)</p>
                </div>
                <div className="rounded-xl bg-white/15 p-3">
                  <p className="text-2xl font-extrabold">{toBn(result.days)}</p>
                  <p className="text-xs text-emerald-100">দিন (Days)</p>
                </div>
              </div>
              <p className="mt-3 text-center text-xs text-emerald-100">
                মোট দিন: {toBn(result.totalDays.toLocaleString())} দিন ({result.years}y {result.months}m {result.days}d)
              </p>
            </div>
          ) : (
            <p className="mt-4 text-center text-xs font-bold text-rose-600">
              সঠিক জন্মতারিখ ও সার্কুলারের তারিখ নির্বাচন করুন।
            </p>
          )}
        </div>

        {/* Eligibility Checklist */}
        {checks.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-100">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              সরকারি চাকরির যোগ্যতা যাচাই
            </h2>
            <div className="space-y-2.5">
              {checks.map((c) => (
                <div
                  key={c.title}
                  className={`flex items-center justify-between rounded-xl border p-3.5 ${
                    c.eligible
                      ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/30"
                      : "border-rose-200 bg-rose-50/50 dark:border-rose-900 dark:bg-rose-950/20"
                  }`}
                >
                  <div>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                      {c.title}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      {c.note}
                    </p>
                  </div>
                  {c.eligible ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white">
                      <CheckCircle2 className="h-3.5 w-3.5" /> যোগ্য
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-1 text-[11px] font-bold text-white">
                      <XCircle className="h-3.5 w-3.5" /> অযোগ্য
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href="/tools/jobs"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Briefcase className="h-3.5 w-3.5" /> চলমান চাকরি দেখুন
              </Link>
              <Link
                href="/tools/image-resizer"
                className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
              >
                300×300 ছবি ও 300×80 স্বাক্ষর →
              </Link>
              <Link
                href="/tools/job-autofill"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
              >
                Job Autofill →
              </Link>
            </div>
          </div>
        )}
      </div>
    </ToolShell>
  );
}
