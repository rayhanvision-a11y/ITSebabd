"use client";

import { useState } from "react";
import { Download, FileText } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

export default function AnyToWordPage() {
  const [title, setTitle] = useState("Document Title");
  const [content, setContent] = useState(
    "এখানে আপনার লেখা পেস্ট করুন বা লিখুন। এক ক্লিকেই এটি MS Word (.doc) ফাইল হিসেবে ডাউনলোড হবে।"
  );

  const downloadDoc = () => {
    const html = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'>
      <head><meta charset='utf-8'><title>${title}</title></head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>${title}</h2>
        <p>${content.replace(/\n/g, "<br/>")}</p>
      </body></html>
    `;
    const blob = new Blob(["\ufeff", html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.toLowerCase().replace(/\s+/g, "-") || "document"}.doc`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ToolShell
      title="Any to Word (.doc)"
      bnSubtitle="যেকোনো লেখা বা ফরম্যাট থেকে সরাসরি MS Word ফাইল তৈরি"
      badge="Free • .DOC Export"
    >
      <div className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Document Heading"
          className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold"
        />
        <textarea
          rows={12}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full rounded-xl border border-slate-200 p-4 text-sm leading-relaxed"
        />
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs text-slate-500">
            <FileText className="h-4 w-4" />
            Compatible with MS Word 2007–2024 &amp; Google Docs
          </span>
          <button
            onClick={downloadDoc}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Download className="h-4 w-4" />
            Download Word (.doc)
          </button>
        </div>
      </div>
    </ToolShell>
  );
}
