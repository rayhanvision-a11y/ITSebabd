"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

export default function CertificateFormatPage() {
  const [certType, setCertType] = useState("চারিত্রিক ও নাগরিকত্ব সনদপত্র");
  const [officeName, setOfficeName] = useState("১নং আদর্শ ইউনিয়ন পরিষদ / পৌরসভা কার্যালয়");
  const [personName, setPersonName] = useState("মোঃ মেহেদী হাসান ফয়সাল");
  const [fatherName, setFatherName] = useState("মোঃ সিরাজুল ইসলাম");
  const [motherName, setMotherName] = useState("মোছাঃ ফাতিমা বেগম");
  const [nidNo, setNidNo] = useState("641 664 6823");
  const [address, setAddress] = useState("গ্রাম: মিরপুর, ডাকঘর: মিরপুর-১০, জেলা: ঢাকা");
  const [bodyText, setBodyText] = useState(
    "এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, উপরোক্ত ব্যক্তি অত্র এলাকার একজন স্থায়ী বাসিন্দা এবং জন্মসূত্রে বাংলাদেশের নাগরিক। আমার জানামতে তিনি কোনো রাষ্ট্রবিরোধী বা সমাজবিরোধী কাজের সাথে জড়িত নন। আমি তাঁর সর্বাঙ্গীণ মঙ্গল কামনা করি।"
  );

  return (
    <ToolShell
      title="Certificate & Prottoyon Format"
      bnSubtitle="নাগরিকত্ব, চারিত্রিক, ওয়ারিশ ও অভিজ্ঞতা সনদ ফরম্যাট (A4 প্রিন্ট)"
      badge="Free • A4 Print"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="no-print space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <input
            value={officeName}
            onChange={(e) => setOfficeName(e.target.value)}
            placeholder="Office / Institution Name"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={certType}
            onChange={(e) => setCertType(e.target.value)}
            placeholder="Certificate Title"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={personName}
            onChange={(e) => setPersonName(e.target.value)}
            placeholder="Applicant Name"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              value={fatherName}
              onChange={(e) => setFatherName(e.target.value)}
              placeholder="Father's Name"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              value={motherName}
              onChange={(e) => setMotherName(e.target.value)}
              placeholder="Mother's Name"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <input
            value={nidNo}
            onChange={(e) => setNidNo(e.target.value)}
            placeholder="NID / Birth Reg No"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Address"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <textarea
            rows={4}
            value={bodyText}
            onChange={(e) => setBodyText(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            onClick={() => window.print()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Printer className="h-4 w-4" />
            Print / Save A4 PDF
          </button>
        </div>

        <div className="lg:col-span-7">
          <div className="mx-auto min-h-[780px] max-w-[720px] rounded-xl border-4 border-double border-slate-800 bg-white p-10 shadow-sm print:shadow-none">
            <div className="border-b-2 border-slate-800 pb-4 text-center">
              <h2 className="text-xl font-extrabold text-slate-900">
                {officeName}
              </h2>
              <p className="mt-2 inline-block rounded-full border border-slate-800 px-5 py-1 text-sm font-bold text-slate-900">
                {certType}
              </p>
            </div>

            <div className="mt-6 flex justify-between text-xs text-slate-600">
              <span>স্মারক নং: ..............</span>
              <span>তারিখ: ০৮/১২/২০২৬</span>
            </div>

            <div className="mt-8 space-y-2 text-sm text-slate-800">
              <p>
                <strong>নাম:</strong> {personName}
              </p>
              <p>
                <strong>পিতা:</strong> {fatherName}
              </p>
              <p>
                <strong>মাতা:</strong> {motherName}
              </p>
              <p>
                <strong>NID / জন্ম নিবন্ধন নং:</strong> {nidNo}
              </p>
              <p>
                <strong>ঠিকানা:</strong> {address}
              </p>
            </div>

            <p className="mt-6 text-justify text-sm leading-7 text-slate-800">
              {bodyText}
            </p>

            <div className="mt-24 flex justify-end">
              <div className="border-t border-slate-800 px-6 pt-2 text-center text-xs font-semibold text-slate-700">
                স্বাক্ষর ও সিলমোহর
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
