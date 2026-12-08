"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Camera,
  Sparkles,
  FileScan,
  CreditCard,
  FileText,
  FileImage,
  PenTool,
  Users,
  Image as ImageIcon,
  Briefcase,
  Megaphone,
  GraduationCap,
  Palette,
  Award,
  Calculator,
  CheckSquare,
  Crop,
  Link2,
  Search,
  ExternalLink,
  Crown,
  PlayCircle,
  ArrowRight,
  Store,
  Send,
  ChevronLeft,
  ChevronRight,
  Eye,
  Calendar,
  Clock,
} from "lucide-react";
import { TOOLS } from "@/lib/tools";
import { ITLANCER_JOBS, ITLANCER_LINKS } from "@/lib/itlancerData";

const ICONS = {
  Camera,
  Sparkles,
  FileScan,
  CreditCard,
  FileText,
  FileImage,
  PenTool,
  Users,
  Image: ImageIcon,
  Briefcase,
  Megaphone,
  GraduationCap,
  Palette,
  Award,
  Calculator,
  CheckSquare,
  Crop,
  Link2,
};

const HERO_SLIDES = [
  {
    badge: "AI PHOTO STUDIO • 01 MIN",
    title: "এআই ফটো স্টুডিও",
    subtitle: "১ মিনিটেই পাসপোর্ট সাইজ ছবি রেডি!",
    tags: ["ক্যাপচার", "ব্যাকগ্রাউন্ড", "স্যুট/পোশাক", "প্রিন্ট"],
    cta: "এখনই শুরু করুন →",
    href: "/tools/ai-photo-studio",
    gradient: "from-emerald-950 via-emerald-800 to-teal-900",
  },
  {
    badge: "NID PRINT READY",
    title: "NID প্রিন্ট রেডি",
    subtitle: "অটো-ক্রপ ও নিখুঁত A4/4R প্রিন্ট!",
    tags: ["অটো ক্রপ", "ক্লিনআপ", "পাশাপাশি", "উপরে-নিচে"],
    cta: "NID প্রিন্ট করুন →",
    href: "/tools/id-card-layout",
    gradient: "from-slate-950 via-emerald-900 to-emerald-700",
  },
  {
    badge: "REVUS PRO PACKAGES",
    title: "সর্বোচ্চ ৫০% ছাড়!",
    subtitle: "স্টুডিও ও কম্পিউটার দোকানের সেরা প্যাকেজ",
    tags: ["AI কয়েন", "প্রো অ্যাক্সেস", "bKash", "Nagad"],
    cta: "প্যাকেজ দেখুন →",
    href: "/pricing",
    gradient: "from-emerald-900 via-teal-800 to-slate-900",
  },
  {
    badge: "A4 PRINT READY",
    title: "ডকুমেন্ট স্ক্যান ক্লিনার",
    subtitle: "ঝাপসা কাগজ ঝকঝকে A4 প্রিন্ট করুন!",
    tags: ["Magic B&W", "Color", "A4 PDF", "PNG"],
    cta: "ডকুমেন্ট ক্লিন করুন →",
    href: "/tools/document-scan",
    gradient: "from-teal-950 via-emerald-800 to-slate-900",
  },
  {
    badge: "TELETALK AUTOFILL",
    title: "জবস্ অটো ফিল",
    subtitle: "টেলিটক চাকরির আবেদন হবে আরও দ্রুত!",
    tags: ["১-ক্লিক কপি", "300×300", "300×80", "প্রোফাইল"],
    cta: "অটো ফিল খুলুন →",
    href: "/tools/job-autofill",
    gradient: "from-slate-900 via-emerald-800 to-teal-800",
  },
];

const LINK_CATS = [
  "সকল",
  "জাতীয় পরিচয় পত্র",
  "পাসপোর্ট",
  "জন্ম নিবন্ধন",
  "ভিসা",
  "মুক্তিযোদ্ধা",
  "রেজাল্ট",
  "ভ্যাট / ই-টিন",
  "টিকেট",
  "ভূমি সেবা",
];

const ACTIVE_SHOPS = [
  { name: "ফয়সাল ডিজিটাল স্টুডিও", loc: "মিরপুর-১০, ঢাকা" },
  { name: "মা কম্পিউটার অ্যান্ড প্রিন্ট", loc: "সদর, কুমিল্লা" },
  { name: "বিসমিল্লাহ অনলাইন সার্ভিস", loc: "চকবাজার, চট্টগ্রাম" },
  { name: "নূর আইটি অ্যান্ড ফটো", loc: "বগুড়া সদর" },
  { name: "আল-আমিন সাইবার পয়েন্ট", loc: "সিলেট সদর" },
  { name: "স্বপ্ন ডিজিটাল ল্যাব", loc: "রাজশাহী" },
  { name: "জনতা কম্পিউটার সেন্টার", loc: "খুলনা" },
  { name: "আদর্শ স্টুডিও অ্যান্ড প্রেস", loc: "রংপুর" },
];

export default function HomePage() {
  const [linkCat, setLinkCat] = useState("সকল");
  const [linkQuery, setLinkQuery] = useState("");
  const [heroIdx, setHeroIdx] = useState(0);
  const [jobPage, setJobPage] = useState(0);
  const [liveLinks, setLiveLinks] = useState(ITLANCER_LINKS);
  const [liveShops, setLiveShops] = useState(
    ACTIVE_SHOPS.map((s) => ({
      id: s.name,
      name: s.name,
      shopCode: s.loc,
      plan: "FREE",
    }))
  );
  const [liveJobs, setLiveJobs] = useState(
    ITLANCER_JOBS.map((j) => ({
      org: j.org,
      post: j.post,
      vacancies: j.vacancies,
      deadline: j.deadline,
      logo: j.logo,
      noticeUrl: j.noticeUrl,
      url: j.url,
    }))
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroIdx((i) => (i + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetch("/api/admin/jobs")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.jobs) && d.jobs.length > 0) {
          setLiveJobs(
            d.jobs.map((j: { org: string; post: string; deadline: string; url: string }) => {
              const matched = ITLANCER_JOBS.find((x) => x.org === j.org);
              return {
                org: j.org,
                post: j.post,
                vacancies: matched?.vacancies ?? "চলমান",
                deadline: j.deadline,
                logo: matched?.logo ?? "",
                noticeUrl: matched?.noticeUrl ?? j.url,
                url: j.url,
              };
            })
          );
        }
      })
      .catch(() => { });

    fetch("/api/links")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.links) && d.links.length > 0) {
          setLiveLinks(d.links);
        }
      })
      .catch(() => { });

    fetch("/api/shops")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.shops) && d.shops.length > 0) {
          setLiveShops(d.shops);
        }
      })
      .catch(() => { });
  }, []);

  const totalJobPages = Math.max(1, Math.ceil(liveJobs.length / 3));
  const visibleJobs = liveJobs.slice(jobPage * 3, jobPage * 3 + 3);
  const activeSlide = HERO_SLIDES[heroIdx];

  const filteredLinks = liveLinks.filter((l) => {
    const matchCat = linkCat === "সকল" || l.cat === linkCat;
    const q = linkQuery.trim().toLowerCase();
    const matchQ =
      !q ||
      l.title.toLowerCase().includes(q) ||
      l.desc.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <div className="bg-[#f2fbf6] text-slate-900">
      {/* 1. Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3.5 py-1 text-xs font-bold text-emerald-700 shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
              </span>
              কম্পিউটার দোকান ও স্টুডিওর পূর্ণাঙ্গ অনলাইন প্ল্যাটফর্ম
            </span>

            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
              দেশের সেরা প্ল্যাটফর্ম{" "}
              <span className="text-emerald-600">
                আইটি ও স্টুডিও সার্ভিসের জন্য
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              ফটোশপ ছাড়াই পাসপোর্ট সাইজ ছবি, NID অটো-ক্রপ প্রিন্ট রেডি, AI
              ব্যাকগ্রাউন্ড রিমুভ, সিভি মেকার, ক্যাশ মেমো ও সকল সরকারি সেবার
              লিংক এক জায়গায়।
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/tools/id-card-layout"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
              >
                NID প্রিন্ট রেডি শুরু করুন
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-800 shadow-sm transition hover:bg-slate-50"
              >
                প্যাকেজ দেখুন
              </Link>
              <Link
                href="/tools/passport-photo"
                className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm font-bold text-amber-800 transition hover:bg-amber-100"
              >
                <PlayCircle className="h-4 w-4" />
                পাসপোর্ট ফটো মেকার
              </Link>
            </div>
          </div>

          {/* Hero Right Banner Slider */}
          <div className="lg:col-span-5">
            <div
              className={`relative overflow-hidden rounded-3xl border-[6px] border-emerald-200/80 bg-gradient-to-br ${activeSlide.gradient} p-7 text-white shadow-xl transition-all`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-block rounded-full bg-amber-400 px-3 py-1 text-[11px] font-extrabold text-slate-900">
                  {activeSlide.badge}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setHeroIdx(
                        (i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
                      )
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                    aria-label="Previous Slide"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setHeroIdx((i) => (i + 1) % HERO_SLIDES.length)
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                    aria-label="Next Slide"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <h2 className="mt-5 text-2xl font-extrabold text-amber-300 sm:text-3xl">
                {activeSlide.title}
              </h2>
              <p className="mt-1.5 text-sm font-bold text-white">
                {activeSlide.subtitle}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5 text-xs font-semibold">
                {activeSlide.tags.map((tag) => (
                  <div
                    key={tag}
                    className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 backdrop-blur"
                  >
                    ✓ {tag}
                  </div>
                ))}
              </div>

              <Link
                href={activeSlide.href}
                className="mt-6 flex w-full items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-600/80 py-2.5 text-xs font-extrabold text-white shadow transition hover:bg-emerald-500"
              >
                {activeSlide.cta}
              </Link>

              {/* Slide Dots */}
              <div className="mt-4 flex items-center justify-center gap-1.5">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => setHeroIdx(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === heroIdx
                        ? "w-6 bg-emerald-400"
                        : "w-2 bg-white/40 hover:bg-white/60"
                    }`}
                    aria-label={`Slide ${idx + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Ongoing Jobs Carousel Slider */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between border-b border-emerald-200/70 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              আপডেটেড সার্কুলার
            </span>
            <h2 className="mt-1.5 text-xl font-extrabold text-slate-900 sm:text-2xl">
              চলমান চাকরি সমূহের তালিকা
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setJobPage((p) => (p - 1 + totalJobPages) % totalJobPages)
              }
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-emerald-400 hover:text-emerald-700"
              aria-label="Previous Jobs"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setJobPage((p) => (p + 1) % totalJobPages)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-emerald-400 hover:text-emerald-700"
              aria-label="Next Jobs"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {visibleJobs.map((job, idx) => (
            <div
              key={`${job.org}-${idx}`}
              className="flex flex-col justify-between rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:border-emerald-300"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1 text-emerald-600">
                    {job.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={job.logo}
                        alt={job.org}
                        className="h-9 w-9 object-contain"
                      />
                    ) : (
                      <Briefcase className="h-5 w-5" />
                    )}
                  </div>
                  <h3 className="line-clamp-1 text-sm font-extrabold text-slate-900">
                    {job.org}
                  </h3>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 font-bold text-emerald-700">
                    <Users className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      পদসংখ্যা: {job.vacancies || "উল্লেখ আছে"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 font-bold text-amber-700">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">বাকি: চলমান</span>
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                  <div className="flex items-center gap-1 rounded-lg bg-slate-50 px-2.5 py-1.5">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span className="truncate">আবেদন চলছে</span>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-slate-50 px-2.5 py-1.5">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span className="truncate">শেষ: {job.deadline}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <a
                  href={job.noticeUrl || job.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-200"
                >
                  <Eye className="h-3.5 w-3.5" />
                  বিস্তারিত দেখুন
                </a>
                <a
                  href={job.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  আবেদন করুন
                </a>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-7 text-center">
          <Link
            href="/tools/jobs"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700"
          >
            সকল সার্কুলার দেখুন →
          </Link>
        </div>
      </section>

      {/* 3. Popular Online Tools (5-Column Icon Grid) */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <span className="text-xs font-bold text-emerald-600">
            • ডিজিটাল স্টুডিও ও ইউটিলিটি
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
            জনপ্রিয় অনলাইন টুলস
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {TOOLS.slice(0, 20).map((tool) => {
            const Icon = ICONS[tool.iconName];
            return (
              <Link
                key={tool.id}
                href={tool.href}
                className="group relative flex flex-col items-center rounded-2xl border border-emerald-100 bg-white p-5 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md"
              >
                {tool.badge === "AI" ? (
                  <span className="absolute left-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-rose-700 text-[10px] font-extrabold text-white shadow">
                    AI
                  </span>
                ) : tool.isPremium ? (
                  <span className="absolute left-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-white shadow-sm">
                    <Crown className="h-3.5 w-3.5" />
                  </span>
                ) : null}

                <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-100 bg-white p-2 shadow-sm">
                  {tool.iconImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={tool.iconImage}
                      alt={tool.bnTitle}
                      className="h-16 w-16 object-contain transition-transform group-hover:scale-105"
                    />
                  ) : (
                    <Icon className="h-10 w-10 text-emerald-600" />
                  )}
                  {tool.tag && (
                    <span
                      className={`absolute -bottom-2 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow ${
                        tool.tag === "নতুন" ? "bg-emerald-600" : "bg-rose-500"
                      }`}
                    >
                      {tool.tag}
                    </span>
                  )}
                </div>

                <h3 className="mt-4 text-sm font-extrabold text-emerald-700">
                  {tool.bnTitle}
                </h3>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Important Links Directory */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-bold text-emerald-600">
              • সরকারি ও জরুরি পোর্টাল
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              গুরুত্বপূর্ণ লিংকসমূহ
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={linkQuery}
              onChange={(e) => setLinkQuery(e.target.value)}
              placeholder="লিংক খুঁজুন (NID, পাসপোর্ট...)"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-4 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="mb-5 flex flex-wrap gap-2">
          {LINK_CATS.map((cat) => (
            <button
              key={cat}
              onClick={() => setLinkCat(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${linkCat === cat
                  ? "bg-emerald-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredLinks.map((item) => (
            <a
              key={item.url}
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-400"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50 p-1">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-8 w-8 object-contain"
                    />
                  ) : (
                    <Link2 className="h-4 w-4 text-emerald-600" />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                    {item.desc}
                  </p>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-emerald-600" />
            </a>
          ))}
        </div>
      </section>

      {/* 5. Active Shop Members */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-5">
          <h2 className="text-xl font-extrabold text-slate-900">
            এক্টিভ শপ সদস্যবৃন্দ
          </h2>
          <p className="text-xs text-slate-500">
            সারাদেশের কম্পিউটার ও ফটো স্টুডিও সমূহ
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {liveShops.map((shop) => (
            <div
              key={shop.id}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Store className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-900">
                  {shop.name}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {shop.shopCode ? `কোড: ${shop.shopCode}` : "Verified Member"} • {shop.plan}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Community / Video CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-14 pt-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-6 rounded-3xl bg-[#0f172a] p-8 text-white shadow-xl lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-bold text-emerald-300">
              • কমিউনিটি ও টিউটোরিয়াল
            </span>
            <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
              নতুন ভিডিও ও সাপ্তাহিক আপডেট সবার আগে পান
            </h2>
            <p className="mt-2 text-xs text-slate-300 sm:text-sm">
              আমাদের নতুন টুলস, ফটোশপ শর্টকাট এবং অনলাইন কাজের টিউটোরিয়াল পেতে
              কমিউনিটিতে যুক্ত থাকুন।
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-xs font-bold text-white hover:bg-emerald-500"
            >
              <Send className="h-4 w-4" />
              প্যাকেজ ও ক্রেডিট দেখুন
            </Link>
            <Link
              href="/tools/prompt-studio"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-5 py-3 text-xs font-bold text-white hover:bg-slate-700"
            >
              <PlayCircle className="h-4 w-4 text-rose-400" />
              প্রম্পট স্টুডিও
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
