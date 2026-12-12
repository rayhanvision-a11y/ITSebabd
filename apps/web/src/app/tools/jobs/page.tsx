"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { ExternalLink, FileText, RefreshCw, Clock, Users, Calendar, X } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";
import { ITLANCER_JOBS } from "@/lib/itlancerData";

interface DbJob {
  id: string;
  org: string;
  post: string;
  vacancies?: string;
  category?: string;
  startDate?: string | null;
  endDate?: string | null;
  deadline: string;
  url: string;
  noticeUrl?: string | null;
}

type FilterKey = "running" | "ending3" | "ending7" | "govt" | "private" | "expired";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toBn(n: number | string) {
  return String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

function formatDateEn(iso?: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function getTimeMeta(endDate?: string | null) {
  if (!endDate) {
    return { isExpired: false, daysLeft: 99, remainingText: "চলমান" };
  }
  const end = new Date(endDate).getTime();
  if (Number.isNaN(end)) {
    return { isExpired: false, daysLeft: 99, remainingText: "চলমান" };
  }
  const diffMs = end - Date.now();
  if (diffMs <= 0) {
    return { isExpired: true, daysLeft: -1, remainingText: "মেয়াদোত্তীর্ণ" };
  }
  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return {
    isExpired: false,
    daysLeft: diffMs / (1000 * 60 * 60 * 24),
    remainingText: `${toBn(days)} দিন ${toBn(hours)} ঘণ্টা`,
  };
}

export default function JobsPage() {
  const [dbJobs, setDbJobs] = useState<DbJob[]>([]);
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterKey>("running");
  const [syncing, setSyncing] = useState(false);
  const [selectedJob, setSelectedJob] = useState<(DbJob & {
    vacancies: string;
    category: string;
    startFormatted: string | null;
    endFormatted: string;
    isExpired: boolean;
    daysLeft: number;
    remainingText: string;
  }) | null>(null);

  const loadJobs = () => {
    fetch("/api/admin/jobs")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.jobs) && d.jobs.length > 0) {
          setDbJobs(d.jobs);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await fetch("/api/sync/jobs", { method: "POST" });
      loadJobs();
    } finally {
      setSyncing(false);
    }
  };

  const normalizedJobs = useMemo(() => {
    const source: DbJob[] =
      dbJobs.length > 0
        ? dbJobs
        : ITLANCER_JOBS.map((j, idx) => ({
            id: `static-${idx}`,
            org: j.org,
            post: j.post,
            vacancies: j.vacancies || "উল্লেখ নেই",
            category: "সরকারি",
            deadline: j.deadline,
            url: j.url,
            noticeUrl: j.noticeUrl || j.url,
          }));

    return source.map((j) => {
      const meta = getTimeMeta(j.endDate);
      return {
        ...j,
        vacancies: j.vacancies || "উল্লেখ নেই",
        category: j.category || "সরকারি",
        startFormatted: formatDateEn(j.startDate),
        endFormatted: formatDateEn(j.endDate) || j.deadline,
        noticeHref: j.noticeUrl || j.url,
        ...meta,
      };
    });
  }, [dbJobs]);

  const counts = useMemo(() => {
    return {
      running: normalizedJobs.filter((j) => !j.isExpired).length,
      ending3: normalizedJobs.filter((j) => !j.isExpired && j.daysLeft <= 3).length,
      ending7: normalizedJobs.filter((j) => !j.isExpired && j.daysLeft <= 7).length,
      govt: normalizedJobs.filter((j) => j.category === "সরকারি").length,
      private: normalizedJobs.filter((j) => j.category === "বেসরকারি").length,
      expired: normalizedJobs.filter((j) => j.isExpired).length,
    };
  }, [normalizedJobs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return normalizedJobs.filter((j) => {
      const matchesQuery =
        !q ||
        j.org.toLowerCase().includes(q) ||
        j.post.toLowerCase().includes(q);
      if (!matchesQuery) return false;

      switch (activeFilter) {
        case "running":
          return !j.isExpired;
        case "ending3":
          return !j.isExpired && j.daysLeft <= 3;
        case "ending7":
          return !j.isExpired && j.daysLeft <= 7;
        case "govt":
          return j.category === "সরকারি";
        case "private":
          return j.category === "বেসরকারি";
        case "expired":
          return j.isExpired;
        default:
          return true;
      }
    });
  }, [normalizedJobs, query, activeFilter]);

  const filterTabs: { key: FilterKey; label: string; count: number }[] = [
    { key: "running", label: "চলমান", count: counts.running },
    { key: "ending3", label: "৩ দিনে শেষ", count: counts.ending3 },
    { key: "ending7", label: "৭ দিনে শেষ", count: counts.ending7 },
    { key: "govt", label: "সরকারি", count: counts.govt },
    { key: "private", label: "বেসরকারি", count: counts.private },
    { key: "expired", label: "মেয়াদোত্তীর্ণ", count: counts.expired },
  ];

  return (
    <ToolShell
      title="সকল সরকারি ও বেসরকারি চাকরি"
      bnSubtitle="সর্বশেষ প্রকাশিত সরকারি ও বেসরকারি চাকরির খবর এবং বিস্তারিত সার্কুলার এখানে পেয়ে যাবেন।"
      badge={`Live • ${toBn(counts.running)} চলমান`}
    >
      {/* Filter Tabs */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {filterTabs.map((tab) => {
          const active = activeFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveFilter(tab.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                active
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {tab.label} ({toBn(tab.count)})
            </button>
          );
        })}
      </div>

      {/* Search & Quick Actions */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="প্রতিষ্ঠান বা পদের নাম লিখুন (যেমন: পুলিশ, স্বাস্থ্য, NSI)..."
          className="w-full max-w-md rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "সিঙ্ক হচ্ছে..." : "লাইভ সিঙ্ক"}
          </button>
          <Link
            href="/tools/age-calculator"
            className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300"
          >
            বয়স ক্যালকুলেটর →
          </Link>
          <Link
            href="/tools/image-resizer"
            className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
          >
            300×300 ছবি ও 300×80 স্বাক্ষর →
          </Link>
          <Link
            href="/tools/job-autofill"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
          >
            Job Autofill →
          </Link>
        </div>
      </div>

      {/* Job Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          এই ক্যাটাগরিতে কোনো চাকরি পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((job, idx) => (
            <div
              key={`${job.id || job.org}-${idx}`}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                    {job.org}
                  </h2>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      job.isExpired
                        ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                        : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    }`}
                  >
                    {job.isExpired ? "মেয়াদোত্তীর্ণ" : "চলমান"}
                  </span>
                </div>

                <p className="mt-2 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-300">
                  {job.post}
                </p>

                <div className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/70">
                  <div className="flex items-center justify-between text-slate-700 dark:text-slate-200">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Users className="h-3.5 w-3.5 text-indigo-500" />
                      পদসংখ্যা:
                    </span>
                    <span className="font-bold">{job.vacancies}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-700 dark:text-slate-200">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Clock className="h-3.5 w-3.5 text-amber-500" />
                      বাকি:
                    </span>
                    <span
                      className={`font-bold ${
                        job.isExpired
                          ? "text-rose-600 dark:text-rose-400"
                          : job.daysLeft <= 3
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {job.remainingText}
                    </span>
                  </div>
                  {job.startFormatted && (
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" /> শুরু:
                      </span>
                      <span>{job.startFormatted}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> শেষ:
                    </span>
                    <span>{job.endFormatted}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedJob(job)}
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <FileText className="h-3.5 w-3.5" /> বিস্তারিত দেখুন
                </button>
                <a
                  href={job.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  আবেদন করুন <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* In-Site Job Detail Modal */}
      {selectedJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setSelectedJob(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    selectedJob.isExpired
                      ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                      : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  }`}
                >
                  {selectedJob.isExpired ? "মেয়াদোত্তীর্ণ" : "চলমান"} • {selectedJob.category}
                </span>
                <h3 className="mt-2 text-lg font-extrabold text-slate-900 dark:text-slate-100">
                  {selectedJob.org}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 rounded-xl bg-slate-50 p-4 text-xs dark:bg-slate-800/70">
              <div>
                <span className="font-bold text-slate-700 dark:text-slate-200">পদের বিবরণ:</span>
                <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                  {selectedJob.post}
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-2 dark:border-slate-700">
                <span className="font-semibold text-slate-600 dark:text-slate-300">মোট পদসংখ্যা:</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{selectedJob.vacancies}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-600 dark:text-slate-300">বাকি সময়:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{selectedJob.remainingText}</span>
              </div>
              {selectedJob.startFormatted && (
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">আবেদন শুরু:</span>
                  <span className="text-slate-700 dark:text-slate-200">{selectedJob.startFormatted}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-600 dark:text-slate-300">আবেদনের শেষ সময়:</span>
                <span className="font-bold text-rose-600 dark:text-rose-400">{selectedJob.endFormatted}</span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={selectedJob.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                অফিসিয়াল পোর্টালে আবেদন করুন <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <Link
                href="/tools/image-resizer"
                className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-xs font-bold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
              >
                ছবি-স্বাক্ষর তৈরি
              </Link>
              <Link
                href="/tools/job-autofill"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
              >
                Autofill
              </Link>
            </div>
          </div>
        </div>
      )}
    </ToolShell>
  );
}
