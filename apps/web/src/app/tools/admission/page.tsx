"use client";

import Link from "next/link";
import { ExternalLink, GraduationCap } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

const ADMISSION_PORTALS = [
  {
    name: "XI Class Admission (একাদশ শ্রেণি ভর্তি)",
    url: "https://xiclassadmission.gov.bd/",
    note: "HSC Admission Official Portal",
  },
  {
    name: "National University (জাতীয় বিশ্ববিদ্যালয়)",
    url: "http://app1.nu.edu.bd/",
    note: "Honours / Degree / Masters Admission (120×150px Photo)",
  },
  {
    name: "GST Integrated Admission (গুচ্ছ ভর্তি)",
    url: "https://gstadmission.ac.bd/",
    note: "General, Science & Technology Universities",
  },
  {
    name: "Bangladesh Technical Education Board (BTEB)",
    url: "http://btebadmission.gov.bd/",
    note: "Polytechnic & Diploma Admission",
  },
];

export default function AdmissionPage() {
  return (
    <ToolShell
      title="Admission Portals & Presets"
      bnSubtitle="কলেজ, ভার্সিটি ও পলিটেকনিক ভর্তির অফিশিয়াল লিংক"
      badge="Free • Admission"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {ADMISSION_PORTALS.map((p) => (
          <div
            key={p.url}
            className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div>
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900">{p.name}</h2>
              </div>
              <p className="mt-2 text-xs text-slate-500">{p.note}</p>
            </div>
            <a
              href={p.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Visit <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        ))}
      </div>
      <div className="mt-6">
        <Link
          href="/tools/image-resizer"
          className="inline-block rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700"
        >
          Resize Admission Photo (120×150px / 300×300px) →
        </Link>
      </div>
    </ToolShell>
  );
}
