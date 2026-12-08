"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

export default function MyJobAdsPage() {
  const [company, setCompany] = useState("রিভাস ডিজিটাল স্টুডিও অ্যান্ড আইটি");
  const [postTitle, setPostTitle] = useState("নিয়োগ বিজ্ঞপ্তি — কম্পিউটার অপারেটর");
  const [salary, setSalary] = useState("বেতন: ১৫,০০০ – ২০,০০০ টাকা (আলোচনা সাপেক্ষে)");
  const [requirements, setRequirements] = useState(
    "• শিক্ষাগত যোগ্যতা: ন্যূনতম HSC / স্নাতক\n• বাংলা ও ইংরেজি টাইপিং, ফটোশপ ও অনলাইন আবেদনের কাজে দক্ষতা\n• যোগাযোগ: 01700-000000 (মিরপুর-১০, ঢাকা)"
  );

  return (
    <ToolShell
      title="My Job Ads & Notice Maker"
      bnSubtitle="দোকান, অফিস বা কোচিংয়ের নিয়োগ বিজ্ঞপ্তি ও নোটিশ ডিজাইন"
      badge="Free • A4 Print"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="no-print space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <input
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={postTitle}
            onChange={(e) => setPostTitle(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={salary}
            onChange={(e) => setSalary(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <textarea
            rows={5}
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            onClick={() => window.print()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Printer className="h-4 w-4" />
            Print Notice (A4)
          </button>
        </div>

        <div className="lg:col-span-7">
          <div className="mx-auto max-w-xl rounded-2xl border-4 border-indigo-700 bg-white p-8 text-center shadow-sm">
            <p className="text-sm font-bold text-indigo-700">{company}</p>
            <h2 className="mt-3 rounded-xl bg-indigo-700 py-3 text-xl font-extrabold text-white">
              {postTitle}
            </h2>
            <p className="mt-4 inline-block rounded-full bg-amber-100 px-4 py-1 text-sm font-bold text-amber-900">
              {salary}
            </p>
            <p className="mt-6 whitespace-pre-line text-left text-sm leading-7 text-slate-800">
              {requirements}
            </p>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
