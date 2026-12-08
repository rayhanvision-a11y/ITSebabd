"use client";

import { useState, useEffect } from "react";
import { ExternalLink, Link2, Search } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";
import { ITLANCER_LINKS } from "@/lib/itlancerData";

const CATS = [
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
  "পুলিশ",
  "BRTA",
];

export default function ImportantLinksPage() {
  const [cat, setCat] = useState("সকল");
  const [query, setQuery] = useState("");
  const [links, setLinks] = useState(ITLANCER_LINKS);

  useEffect(() => {
    fetch("/api/links")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.links) && d.links.length > 0) {
          setLinks(d.links);
        }
      })
      .catch(() => {});
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = links.filter((l) => {
    const matchCat = cat === "সকল" || l.cat === cat;
    const matchQ =
      !q ||
      l.title.toLowerCase().includes(q) ||
      l.desc.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <ToolShell
      title="গুরুত্বপূর্ণ সরকারি ও অনলাইন লিংকসমূহ"
      bnSubtitle="জাতীয় পরিচয়পত্র, পাসপোর্ট, ভিসা চেক, মুক্তিযোদ্ধা, ই-টিন, টিকেট ও বোর্ড রেজাল্ট"
      badge={`Free • ${filtered.length} Links`}
    >
      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          {CATS.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${cat === c
                  ? "bg-emerald-600 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="লিংক খুঁজুন..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-4 text-xs"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((l) => (
          <a
            key={l.url}
            href={l.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-400 hover:shadow"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-emerald-50 p-1 text-emerald-600">
                {l.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={l.image}
                    alt={l.title}
                    className="h-8 w-8 object-contain"
                  />
                ) : (
                  <Link2 className="h-4 w-4" />
                )}
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">{l.title}</h2>
                <p className="mt-1 text-xs text-slate-500">{l.desc}</p>
                <span className="mt-2 inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  {l.cat}
                </span>
              </div>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0 text-emerald-600" />
          </a>
        ))}
      </div>
    </ToolShell>
  );
}
