"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

const PROMPTS = [
  {
    id: "formal-suit",
    title: "Passport Formal Suit & Clean Backdrop",
    prompt:
      "Keep the exact same face, facial features, and skin tone. Dress the person in a crisp dark navy formal blazer, white collared shirt, and matching tie. Replace the background with a clean solid studio light-blue backdrop, balanced studio lighting, sharp focus, passport photo style.",
  },
  {
    id: "female-formal",
    title: "Official Female Passport Attire",
    prompt:
      "Preserve exact facial identity without altering features. Dress in neat formal office attire (solid blazer or modest formal wear), clean white studio background, soft even lighting, realistic skin texture, high resolution passport photo.",
  },
  {
    id: "doc-restore",
    title: "Old Blurry Document Cleanup",
    prompt:
      "Enhance and sharpen all printed text and signatures, remove paper yellowing, folds, and camera shadows while keeping every letter, number, and stamp 100% faithful to the original document. Pure white paper background.",
  },
];

export default function PromptStudioPage() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1200);
  };

  return (
    <ToolShell
      title="Prompt Studio"
      bnSubtitle="ফরমাল পোশাক, পাসপোর্ট ছবি ও ডকুমেন্ট এডিটিংয়ের রেডি AI প্রম্পট"
      badge="Free • 1-Click Copy"
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {PROMPTS.map((p) => (
          <div
            key={p.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div>
              <h2 className="text-sm font-bold text-slate-900">{p.title}</h2>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                {p.prompt}
              </p>
            </div>
            <button
              onClick={() => copy(p.id, p.prompt)}
              className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              {copiedId === p.id ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copy Prompt
                </>
              )}
            </button>
          </div>
        ))}
      </div>
    </ToolShell>
  );
}
