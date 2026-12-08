import Link from "next/link";
import {
  Crown,
  CheckCircle2,
  RefreshCw,
  Zap,
  Gem,
  Shield,
  HelpCircle,
} from "lucide-react";

const PACKAGES = [
  {
    id: "plan-1m",
    badge: "সেভিংস প্ল্যান",
    name: "প্রাথমিক",
    duration: "১ মাস",
    price: "৯৯",
    perMonth: "৯৯ টাকা / মাস",
    desc: "নতুনদের ট্রায়াল ও জরুরি কাজের জন্য উপযোগী",
    icon: Zap,
    highlighted: false,
    features: [
      "১ মাস সম্পূর্ণ মেয়াদ",
      "বিজি রিমোভ (আনলিমিটেড)",
      "ইনহ্যান্স (আনলিমিটেড)",
      "আপস্কেল (আনলিমিটেড)",
      "NID প্রিন্ট রেডি",
      "A4 প্রিন্ট রেডি",
      "জবস্ অটোফিল (আনলিমিটেড)",
      "রেগুলার আপডেট লিংক",
      "ফাইল ফরমেট ডাউনলোড দিনে সর্বোচ্চ ৫টি/মাসে ২০টি",
      "সকল টুলস্ এর আনলিমিটেড একসেস (AI ছাড়া)",
      "বেসিক সাপোর্ট",
    ],
  },
  {
    id: "plan-3m",
    badge: "রেকমেন্ডেড চয়েস",
    name: "জনপ্রিয়",
    duration: "৩ মাস",
    price: "২০০",
    perMonth: "≈ ৬৭ টাকা / মাস",
    desc: "স্বল্পমেয়াদী নিয়মিত প্রজেক্টের জন্য সেরা পছন্দ",
    icon: Zap,
    highlighted: false,
    features: [
      "৩ মাস সম্পূর্ণ মেয়াদ",
      "বিজি রিমোভ (আনলিমিটেড)",
      "ইনহ্যান্স (আনলিমিটেড)",
      "আপস্কেল (আনলিমিটেড)",
      "NID প্রিন্ট রেডি",
      "A4 প্রিন্ট রেডি",
      "জবস্ অটোফিল (আনলিমিটেড)",
      "রেগুলার আপডেট লিংক",
      "ফাইল ফরমেট ডাউনলোড",
      "সকল টুলস্ এর আনলিমিটেড একসেস (AI ছাড়া)",
      "প্রায়োরিটি সাপোর্ট",
    ],
  },
  {
    id: "plan-6m",
    badge: "সাশ্রয়ী",
    name: "প্রচেষ্টা",
    duration: "৬ মাস",
    price: "৩০০",
    perMonth: "≈ ৫০ টাকা / মাস",
    desc: "সর্বাধিক নির্বাচিত এবং সবচেয়ে ভারসাম্যপূর্ণ প্ল্যান",
    icon: Gem,
    highlighted: true,
    features: [
      "৬ মাস সম্পূর্ণ মেয়াদ",
      "বিজি রিমোভ (আনলিমিটেড)",
      "ইনহ্যান্স (আনলিমিটেড)",
      "আপস্কেল (আনলিমিটেড)",
      "NID প্রিন্ট রেডি",
      "A4 প্রিন্ট রেডি",
      "জবস্ অটোফিল (আনলিমিটেড)",
      "রেগুলার আপডেট লিংক",
      "ফাইল ফরমেট ডাউনলোড",
      "সকল টুলস্ এর আনলিমিটেড একসেস (AI ছাড়া)",
      "ডেডিকেটেড সাপোর্ট",
    ],
  },
  {
    id: "plan-12m",
    badge: "সর্বোচ্চ সাশ্রয়ী",
    name: "উদ্যম",
    duration: "১২ মাস",
    price: "৫০০",
    perMonth: "৪২ টাকা / মাস",
    desc: "পেশাদার ব্যবসায়ী ও নিয়মিত কাজের জন্য সর্বোচ্চ সাশ্রয়ী প্ল্যান",
    icon: Shield,
    highlighted: false,
    features: [
      "১২ মাস (১ বছর) মেয়াদ",
      "বিজি রিমোভ (আনলিমিটেড)",
      "ইনহ্যান্স (আনলিমিটেড)",
      "আপস্কেল (আনলিমিটেড)",
      "NID প্রিন্ট রেডি",
      "A4 প্রিন্ট রেডি",
      "জবস্ অটোফিল (আনলিমিটেড)",
      "রেগুলার আপডেট লিংক",
      "ফাইল ফরমেট ডাউনলোড (আনলিমিটেড)",
      "সকল টুলস্ এর আনলিমিটেড একসেস (AI ছাড়া)",
      "VIP প্রায়োরিটি সাপোর্ট",
    ],
  },
];

const FAQS = [
  {
    q: "এআই কয়েন (AI Coin) এবং প্যাকেজ (Package)-এর মধ্যে পার্থক্য কী?",
    a: "ITSebaBD-র এআই টুলগুলো চালানোর জন্য আলাদাভাবে এআই কয়েন কিনতে হয়, যেখানে প্রতিটি জেনারেশনের জন্য নির্দিষ্ট কয়েন কাটে। অন্যদিকে, বাকি সকল টুলস (ফটো স্টুডিও, এনআইডি প্রিন্ট রেডি, A4 প্রিন্ট রেডি, জবস অটোফিল, QR প্রিন্ট ইনবক্স ইত্যাদি) আনলিমিটেড ব্যবহারের জন্য যেকোনো একটি প্যাকেজ অ্যাক্টিভ করলেই হয়।",
  },
  {
    q: "ব্যাকগ্রাউন্ড রিমুভ, ইনহ্যান্স বা আপস্কেল করতে কেমন সময় লাগে?",
    a: "ব্যাকগ্রাউন্ড রিমুভ হতে ১ থেকে ৩ সেকেন্ড এবং প্রিন্ট-রেডি ডকুমেন্ট তৈরি হতে ১ সেকেন্ডেরও কম সময় লাগে।",
  },
  {
    q: "একটি অ্যাকাউন্ট বা আইডি কয়টি কম্পিউটারে ব্যবহার করা যাবে?",
    a: "আপনার প্রতিষ্ঠানের অধীনে থাকা একাধিক কম্পিউটারে একই আইডি লগইন করে ব্যবহার করতে পারবেন। তবে ভিন্ন ভিন্ন লোকেশন থেকে শেয়ার করলে অ্যাকাউন্ট ব্লক হওয়ার ঝুঁকি থাকবে।",
  },
  {
    q: "চাকরি ও ভর্তি সংক্রান্ত আর কী কী সেবা পাওয়া যাবে?",
    a: "চলমান সরকারি চাকরি ও ভর্তি তথ্যের পাশাপাশি কাস্টম বিজ্ঞাপন তৈরি, ছবি রিসাইজ (300×300 / 300×80) এবং জবস অটোফিল সুবিধা ব্যবহার করতে পারবেন।",
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#f2fbf6] px-4 py-16 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-16 space-y-4 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/60 bg-emerald-500/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-emerald-700 shadow-xs sm:text-sm">
            <Crown className="h-4 w-4 text-amber-500" />
            <span>প্রিমিয়াম মেম্বারশিপ প্ল্যান</span>
          </div>

          <h1 className="text-3xl font-black tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            বাজেটের মধ্যে সেরা{" "}
            <span className="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
              আনলিমিটেড
            </span>{" "}
            সেবা
          </h1>

          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            কোনো লুকানো চার্জ নেই। আপনার সুবিধাজনক সময়সীমা নির্বাচন করুন এবং
            ITSebaBD-র সব ফাইল, টুলস ও আপডেট এক জায়গায় উপভোগ করুন।
          </p>

          <div className="flex flex-wrap items-center justify-center gap-6 pt-3 text-xs font-medium text-slate-600 sm:text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>ইনস্ট্যান্ট অ্যাক্টিভেশন</span>
            </div>
            <div className="flex items-center gap-2">
              <RefreshCw className="h-3.5 w-3.5 text-emerald-600" />
              <span>নিয়মিত কনটেন্ট আপডেট</span>
            </div>
          </div>
        </div>

        {/* 4-Column Package Cards */}
        <div className="mb-24 grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PACKAGES.map((pkg) => {
            const Icon = pkg.icon;
            return (
              <div
                key={pkg.id}
                className={`relative flex flex-col justify-between rounded-3xl transition-all duration-300 ${pkg.highlighted
                    ? "z-10 border-2 border-emerald-600 bg-gradient-to-b from-white via-slate-50 to-emerald-50/30 p-7 shadow-xl shadow-emerald-600/20 lg:-translate-y-4 lg:p-8"
                    : "border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50 hover:-translate-y-1 hover:border-slate-300 sm:p-7"
                  }`}
              >
                <div
                  className={`absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3.5 py-1 text-[11px] font-black uppercase tracking-wider shadow-md ${pkg.highlighted
                      ? "bg-gradient-to-r from-emerald-600 to-teal-500 text-white ring-2 ring-white"
                      : "border border-slate-700 bg-slate-800 text-slate-200"
                    }`}
                >
                  {pkg.badge}
                </div>

                <div>
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <h3
                        className={`font-bold text-slate-900 ${pkg.highlighted ? "text-2xl" : "text-xl"
                          }`}
                      >
                        {pkg.name}
                      </h3>
                      <span className="mt-1 inline-block rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        {pkg.duration}
                      </span>
                    </div>
                    <div
                      className={`shrink-0 rounded-2xl p-3 ${pkg.highlighted
                          ? "bg-gradient-to-br from-emerald-600 to-teal-500 text-white shadow-md shadow-emerald-600/30"
                          : "bg-slate-100 text-slate-600"
                        }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>

                  <p className="mb-5 min-h-8 text-xs leading-normal text-slate-500">
                    {pkg.desc}
                  </p>

                  <div className="mb-6 border-y border-slate-100 pb-4 pt-2">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xs font-bold uppercase text-slate-500">
                        ৳
                      </span>
                      <span
                        className={`font-black tracking-tight text-slate-900 ${pkg.highlighted
                            ? "text-4xl sm:text-5xl"
                            : "text-3xl sm:text-4xl"
                          }`}
                      >
                        {pkg.price}
                      </span>
                      <span className="ml-1 text-xs font-medium text-slate-500">
                        / {pkg.duration}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] font-semibold text-emerald-700">
                      {pkg.perMonth}
                    </div>
                  </div>

                  <ul className="mb-8 space-y-3">
                    {pkg.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2.5 text-xs leading-snug text-slate-700 sm:text-sm"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={`/checkout?plan=${pkg.id}`}
                  className={`block w-full cursor-pointer rounded-xl px-4 py-3.5 text-center text-sm font-bold shadow-md transition-all duration-200 active:scale-98 ${pkg.highlighted
                      ? "bg-gradient-to-r from-emerald-600 to-teal-500 font-black text-white shadow-emerald-600/30 hover:from-emerald-500 hover:to-teal-400"
                      : "bg-slate-900 text-white hover:bg-slate-800"
                    }`}
                >
                  এখনই শুরু করুন
                </Link>
              </div>
            );
          })}
        </div>

        {/* FAQ Section */}
        <div className="mx-auto max-w-4xl">
          <div className="mb-8 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
              <HelpCircle className="h-3.5 w-3.5" />
              সাধারণ জিজ্ঞাসা
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              প্যাকেজ ও সেবা সংক্রান্ত প্রশ্নোত্তর
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm"
              >
                <h3 className="text-sm font-extrabold text-slate-900">
                  {item.q}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
