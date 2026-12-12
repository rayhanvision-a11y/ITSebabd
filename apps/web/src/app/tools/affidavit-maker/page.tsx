"use client";

import { useState } from "react";
import { Printer, Download } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

const TEMPLATES = [
  {
    id: "name-correction",
    label: "নাম / তথ্য সংশোধন হলফনামা",
    heading: "হলফনামা (নাম সংশোধন সংক্রান্ত)",
    body: (d: Record<string, string>) =>
      `আমি ${d.name}, পিতা: ${d.father}, মাতা: ${d.mother}, NID নং: ${d.nid}, ঠিকানা: ${d.address} — এই মর্মে সজ্ঞানে হলফপূর্বক ঘোষণা করিতেছি যে, আমার প্রকৃত ও সঠিক নাম "${d.correctInfo}"। কিন্তু ভুলবশত আমার ${d.wrongDoc}-এ আমার নাম "${d.wrongInfo}" লিপিবদ্ধ হইয়াছে। প্রকৃতপক্ষে "${d.correctInfo}" এবং "${d.wrongInfo}" একই ও অভিন্ন ব্যক্তি। ভবিষ্যতে সকল সরকারি-বেসরকারি কাজে আমার সঠিক নাম "${d.correctInfo}" ব্যবহৃত হইবে।`,
  },
  {
    id: "lost-doc",
    label: "হারানো ডকুমেন্ট হলফনামা",
    heading: "হলফনামা (হারানো কাগজপত্র সংক্রান্ত)",
    body: (d: Record<string, string>) =>
      `আমি ${d.name}, পিতা: ${d.father}, মাতা: ${d.mother}, NID নং: ${d.nid}, ঠিকানা: ${d.address} — সজ্ঞানে হলফপূর্বক ঘোষণা করিতেছি যে, আমার ${d.wrongDoc} (নম্বর/তথ্য: ${d.wrongInfo}) বিগত দিনে হারাইয়া গিয়াছে। অনেক খোঁজাখুঁজি করিয়াও উহা পাওয়া যায় নাই। এই বিষয়ে সংশ্লিষ্ট থানায় সাধারণ ডায়েরি (জিডি নং: ${d.correctInfo}) করা হইয়াছে। উক্ত দলিল/কাগজপত্রের ডুপ্লিকেট কপি উত্তোলন ও ব্যবহারের জন্য অত্র হলফনামা সম্পাদন করিলাম।`,
  },
  {
    id: "age-income",
    label: "বয়স ও অভিভাবক হলফনামা",
    heading: "হলফনামা (বয়স / অভিভাবকত্ব সংক্রান্ত)",
    body: (d: Record<string, string>) =>
      `আমি ${d.name}, পিতা: ${d.father}, মাতা: ${d.mother}, NID নং: ${d.nid}, ঠিকানা: ${d.address} — হলফপূর্বক ঘোষণা করিতেছি যে, আমার প্রকৃত জন্ম তারিখ / তথ্য "${d.correctInfo}"। উপরে বর্ণিত সকল তথ্য আমার জ্ঞান ও বিশ্বাস মতে সম্পূর্ণ সত্য ও সঠিক।`,
  },
];

export default function AffidavitMakerPage() {
  const [tplId, setTplId] = useState("name-correction");
  const [courtName, setCourtName] = useState(
    "বিজ্ঞ জুডিসিয়াল ম্যাজিস্ট্রেট / নোটারি পাবলিক কার্যালয়, ঢাকা"
  );
  const [stampMarginIn, setStampMarginIn] = useState(3.8);
  const [paperSize, setPaperSize] = useState<"legal" | "a4">("legal");
  const [fields, setFields] = useState({
    name: "মোঃ মেহেদী হাসান ফয়সাল",
    father: "মোঃ সিরাজুল ইসলাম",
    mother: "মোছাঃ ফাতিমা বেগম",
    nid: "6416646823",
    address: "মিরপুর-১০, ঢাকা-১২১৬",
    wrongDoc: "এসএসসি সনদপত্র",
    wrongInfo: "মেহেদি হাসান ফয়সল",
    correctInfo: "মোঃ মেহেদী হাসান ফয়সাল",
  });

  const tpl = TEMPLATES.find((t) => t.id === tplId) ?? TEMPLATES[0];
  const generatedBody = tpl.body(fields);

  const downloadDoc = () => {
    const topSpace = `${stampMarginIn}in`;
    const html = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'>
      <head><meta charset='utf-8'><title>${tpl.heading}</title></head>
      <body style="font-family: 'Nikosh', 'SutonnyMJ', Arial, sans-serif; padding-top: ${topSpace}; line-height: 1.8;">
        <h3 style="text-align:center;">${courtName}</h3>
        <h2 style="text-align:center; text-decoration:underline;">${tpl.heading}</h2>
        <p style="text-align:justify;">${generatedBody}</p>
        <p style="margin-top:40px;">উপরোক্ত বর্ণনা আমার জ্ঞান ও বিশ্বাস মতে সত্য।</p>
        <p style="margin-top:60px; text-align:right;">হলফকারীর স্বাক্ষর</p>
      </body></html>
    `;
    const blob = new Blob(["\ufeff", html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `affidavit-${tplId}.doc`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ToolShell
      title="Affidavit & Holofnama Maker"
      bnSubtitle="জজ কোর্ট ও নোটারি পাবলিকের হলফনামা (স্ট্যাম্প মার্জিন ও Legal প্রিন্ট)"
      badge="Court & Legal • Stamp Ready"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="no-print space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <select
            value={tplId}
            onChange={(e) => setTplId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
          >
            {TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>

          <input
            value={courtName}
            onChange={(e) => setCourtName(e.target.value)}
            placeholder="আদালত / নোটারি পাবলিক"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <input
              value={fields.name}
              onChange={(e) => setFields({ ...fields, name: e.target.value })}
              placeholder="হলফকারীর নাম"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              value={fields.nid}
              onChange={(e) => setFields({ ...fields, nid: e.target.value })}
              placeholder="NID নম্বর"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              value={fields.father}
              onChange={(e) => setFields({ ...fields, father: e.target.value })}
              placeholder="পিতার নাম"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              value={fields.mother}
              onChange={(e) => setFields({ ...fields, mother: e.target.value })}
              placeholder="মাতার নাম"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <input
            value={fields.address}
            onChange={(e) => setFields({ ...fields, address: e.target.value })}
            placeholder="ঠিকানা"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <input
            value={fields.wrongDoc}
            onChange={(e) => setFields({ ...fields, wrongDoc: e.target.value })}
            placeholder="কাগজপত্রের নাম (যেমন: এসএসসি সনদ)"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              value={fields.wrongInfo}
              onChange={(e) =>
                setFields({ ...fields, wrongInfo: e.target.value })
              }
              placeholder="ভুল তথ্য / নম্বর"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              value={fields.correctInfo}
              onChange={(e) =>
                setFields({ ...fields, correctInfo: e.target.value })
              }
              placeholder="সঠিক তথ্য / জিডি নং"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-900">
                স্ট্যাম্প পেপার টপ মার্জিন ({stampMarginIn.toFixed(1)} ইঞ্চি)
              </span>
              <select
                value={paperSize}
                onChange={(e) => setPaperSize(e.target.value as "legal" | "a4")}
                className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-xs font-semibold"
              >
                <option value="legal">Legal (স্ট্যাম্প)</option>
                <option value="a4">A4</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { label: "১০০/৩০০৳ স্ট্যাম্প (3.8\")", val: 3.8 },
                { label: "কোর্ট/কার্টিজ (2.5\")", val: 2.5 },
                { label: "সাধারণ পেপার (0.5\")", val: 0.5 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setStampMarginIn(p.val)}
                  className={`rounded-lg border px-2 py-1.5 text-[10px] font-bold transition ${
                    Math.abs(stampMarginIn - p.val) < 0.05
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-100"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <input
              type="range"
              min={0.5}
              max={5}
              step={0.1}
              value={stampMarginIn}
              onChange={(e) => setStampMarginIn(Number(e.target.value))}
              className="w-full accent-emerald-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              onClick={() => window.print()}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Printer className="h-4 w-4" />
              Print ({paperSize.toUpperCase()})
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

        {/* Live Stamp Preview */}
        <div className="lg:col-span-7">
          <div className="mx-auto max-w-[700px] rounded-xl border border-slate-300 bg-white p-10 shadow-sm print:border-0 print:shadow-none">
            {stampMarginIn > 0.6 && (
              <div
                style={{ height: `${stampMarginIn}in` }}
                className="mb-4 flex items-center justify-center rounded-lg border-2 border-dashed border-amber-300 bg-amber-50/40 text-xs font-semibold text-amber-800 print:border-0 print:bg-transparent print:text-transparent"
              >
                স্ট্যাম্প পেপারের উপরের অংশ — {stampMarginIn.toFixed(1)} ইঞ্চি (প্রিন্টের সময় ফাঁকা থাকবে)
              </div>
            )}

            <div className="text-center">
              <p className="text-sm font-bold text-slate-800">{courtName}</p>
              <h2 className="mt-2 inline-block border-b-2 border-slate-900 pb-1 text-base font-extrabold text-slate-900">
                {tpl.heading}
              </h2>
            </div>

            <p className="mt-6 text-justify text-sm leading-8 text-slate-800">
              {generatedBody}
            </p>

            <p className="mt-6 text-sm text-slate-700">
              উপরোক্ত বর্ণনা আমার জ্ঞান ও বিশ্বাস মতে সম্পূর্ণ সত্য ও সঠিক। অদ্য
              ০৮/১২/২০২৬ ইং তারিখে স্বাক্ষর করিলাম।
            </p>

            <div className="mt-20 flex justify-between text-xs font-semibold text-slate-700">
              <div className="border-t border-slate-800 px-4 pt-1.5">
                শনাক্তকারীর স্বাক্ষর (অ্যাডভোকেট)
              </div>
              <div className="border-t border-slate-800 px-4 pt-1.5">
                হলফকারীর স্বাক্ষর
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
