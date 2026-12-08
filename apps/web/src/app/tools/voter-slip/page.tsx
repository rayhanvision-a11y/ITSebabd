"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

export default function VoterSlipPage() {
  const [name, setName] = useState("মোঃ মেহেদী হাসান ফয়সাল");
  const [father, setFather] = useState("মোঃ সিরাজুল ইসলাম");
  const [voterNo, setVoterNo] = useState("260123456789");
  const [serial, setSerial] = useState("0452");
  const [ward, setWard] = useState("ওয়ার্ড নং - ১০");
  const [center, setCenter] = useState("মিরপুর আদর্শ উচ্চ বিদ্যালয়, কেন্দ্র-২");

  return (
    <ToolShell
      title="Voter Slip Maker"
      bnSubtitle="নির্বাচনী ভোটার স্লিপ তৈরি ও প্রিন্ট করুন"
      badge="Free • Print Ready"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="no-print space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ভোটারের নাম"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={father}
            onChange={(e) => setFather(e.target.value)}
            placeholder="পিতা/স্বামীর নাম"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              value={voterNo}
              onChange={(e) => setVoterNo(e.target.value)}
              placeholder="ভোটার নং"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              value={serial}
              onChange={(e) => setSerial(e.target.value)}
              placeholder="ক্রমিক নং"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <input
            value={ward}
            onChange={(e) => setWard(e.target.value)}
            placeholder="ওয়ার্ড / এলাকা"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={center}
            onChange={(e) => setCenter(e.target.value)}
            placeholder="ভোট কেন্দ্র"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            onClick={() => window.print()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Printer className="h-4 w-4" />
            Print Voter Slip
          </button>
        </div>

        <div className="lg:col-span-7">
          <div className="mx-auto max-w-md rounded-xl border-2 border-dashed border-slate-800 bg-white p-6 shadow-sm">
            <div className="border-b border-slate-300 pb-2 text-center">
              <h2 className="text-base font-extrabold text-slate-900">
                ভোটার স্লিপ
              </h2>
              <p className="text-xs text-slate-500">{ward}</p>
            </div>
            <div className="mt-4 space-y-2 text-sm text-slate-800">
              <p>
                <strong>ক্রমিক নং:</strong> {serial}
              </p>
              <p>
                <strong>নাম:</strong> {name}
              </p>
              <p>
                <strong>পিতা/স্বামী:</strong> {father}
              </p>
              <p>
                <strong>ভোটার নং:</strong> {voterNo}
              </p>
              <p>
                <strong>ভোট কেন্দ্র:</strong> {center}
              </p>
            </div>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
