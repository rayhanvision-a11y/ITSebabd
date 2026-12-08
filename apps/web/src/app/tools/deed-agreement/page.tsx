"use client";

import { useState } from "react";
import { Printer, Download } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

const DEED_TYPES = [
  {
    id: "shop-rent",
    label: "দোকান / বাড়ি ভাড়ার চুক্তিনামা",
    title: "দোকান / বাড়ি ভাড়ার চুক্তিনামা",
  },
  {
    id: "land-bayna",
    label: "জমি বিক্রয়ের বায়নাপত্র",
    title: "জমি বিক্রয়ের বায়নাপত্র দলিল",
  },
  {
    id: "partnership",
    label: "অংশীদারি ব্যবসায়ের চুক্তিনামা",
    title: "অংশীদারি ব্যবসায়ের চুক্তিনামা",
  },
];

export default function DeedAgreementPage() {
  const [deedId, setDeedId] = useState("shop-rent");
  const [party1, setParty1] = useState("মোঃ সিরাজুল ইসলাম (মালিক / ১ম পক্ষ)");
  const [party2, setParty2] = useState("মোঃ করিম উদ্দিন (ভাড়াটিয়া / ২য় পক্ষ)");
  const [propertyDesc, setPropertyDesc] = useState(
    "মিরপুর-১০, ঢাকা-১২১৬ এর নিচতলায় অবস্থিত ১০×১২ ফুটের একটি পাকা দোকান ঘর।"
  );
  const [terms, setTerms] = useState(
    "১. মাসিক ভাড়া: ১৫,০০০/- (পনেরো হাজার) টাকা, প্রতি মাসের ১০ তারিখের মধ্যে পরিশোধযোগ্য।\n২. জামানত (অগ্রিম): ১,০০,০০০/- (এক লক্ষ) টাকা।\n৩. চুক্তির মেয়াদ: অদ্য হইতে ০৩ (তিন) বৎসর বলবৎ থাকিবে।\n৪. বিদ্যুৎ ও অন্যান্য বিল ২য় পক্ষ বহন করিবেন।"
  );
  const [stampMargin, setStampMargin] = useState(true);

  const deed = DEED_TYPES.find((d) => d.id === deedId) ?? DEED_TYPES[0];

  const downloadDoc = () => {
    const topSpace = stampMargin ? "3.5in" : "0.7in";
    const html = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'>
      <head><meta charset='utf-8'><title>${deed.title}</title></head>
      <body style="font-family: 'Nikosh', Arial, sans-serif; padding-top: ${topSpace}; line-height: 1.8;">
        <h2 style="text-align:center; text-decoration:underline;">${deed.title}</h2>
        <p><strong>১ম পক্ষ:</strong> ${party1}</p>
        <p><strong>২য় পক্ষ:</strong> ${party2}</p>
        <p><strong>সম্পত্তি / বিষয়:</strong> ${propertyDesc}</p>
        <p>${terms.replace(/\n/g, "<br/>")}</p>
        <br/><br/>
        <table style="width:100%; margin-top:50px;">
          <tr><td>১ম পক্ষের স্বাক্ষর</td><td style="text-align:right;">২য় পক্ষের স্বাক্ষর</td></tr>
        </table>
      </body></html>
    `;
    const blob = new Blob(["\ufeff", html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${deedId}.doc`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ToolShell
      title="Agreement & Deed Format"
      bnSubtitle="বাড়ি/দোকান ভাড়া, বায়নাপত্র ও অংশীদারি চুক্তিনামা (স্ট্যাম্প মার্জিনসহ)"
      badge="Court & Legal • .DOC & Print"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="no-print space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <select
            value={deedId}
            onChange={(e) => setDeedId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
          >
            {DEED_TYPES.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>

          <input
            value={party1}
            onChange={(e) => setParty1(e.target.value)}
            placeholder="১ম পক্ষের নাম ও পরিচয়"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <input
            value={party2}
            onChange={(e) => setParty2(e.target.value)}
            placeholder="২য় পক্ষের নাম ও পরিচয়"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <textarea
            rows={2}
            value={propertyDesc}
            onChange={(e) => setPropertyDesc(e.target.value)}
            placeholder="তফসিল / সম্পত্তি বিবরণ"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <textarea
            rows={6}
            value={terms}
            onChange={(e) => setTerms(e.target.value)}
            placeholder="শর্তাবলি"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />

          <label className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
            <input
              type="checkbox"
              checked={stampMargin}
              onChange={(e) => setStampMargin(e.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
            নন-জুডিসিয়াল স্ট্যাম্প টপ মার্জিন (৩.৫ ইঞ্চি)
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => window.print()}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Printer className="h-4 w-4" />
              Print Deed
            </button>
            <button
              onClick={downloadDoc}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Download .DOC
            </button>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="mx-auto max-w-[700px] rounded-xl border border-slate-300 bg-white p-10 shadow-sm print:border-0 print:shadow-none">
            {stampMargin && (
              <div className="mb-6 flex h-44 items-center justify-center rounded-lg border-2 border-dashed border-amber-300 bg-amber-50/40 text-xs font-semibold text-amber-800 print:border-0 print:bg-transparent print:text-transparent">
                নন-জুডিসিয়াল স্ট্যাম্পের উপরের অংশ (প্রিন্টের সময় ফাঁকা থাকবে)
              </div>
            )}

            <h2 className="text-center text-lg font-extrabold text-slate-900 underline">
              {deed.title}
            </h2>

            <div className="mt-6 space-y-2 text-sm text-slate-800">
              <p>
                <strong>১ম পক্ষ:</strong> {party1}
              </p>
              <p>
                <strong>২য় পক্ষ:</strong> {party2}
              </p>
              <p>
                <strong>সম্পত্তি / বিষয়:</strong> {propertyDesc}
              </p>
            </div>

            <div className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-800">
              {terms}
            </div>

            <div className="mt-20 flex justify-between text-xs font-semibold text-slate-700">
              <div className="border-t border-slate-800 px-5 pt-1.5">
                ১ম পক্ষের স্বাক্ষর
              </div>
              <div className="border-t border-slate-800 px-5 pt-1.5">
                সাক্ষীগণের স্বাক্ষর
              </div>
              <div className="border-t border-slate-800 px-5 pt-1.5">
                ২য় পক্ষের স্বাক্ষর
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
