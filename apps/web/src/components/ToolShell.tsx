"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Crown } from "lucide-react";

interface ToolShellProps {
  title: string;
  bnSubtitle: string;
  badge?: string;
  children: React.ReactNode;
}

export function ToolShell({
  title,
  bnSubtitle,
  badge = "Free",
  children,
}: ToolShellProps) {
  const [usage, setUsage] = useState<{
    plan: string;
    remaining: number | null;
    limit: number | null;
  } | null>(null);

  useEffect(() => {
    fetch("/api/usage/check")
      .then((r) => r.json())
      .then((d) => setUsage(d))
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-emerald-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to All Tools
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {title}
            </h1>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              {badge}
            </span>
          </div>
          <p className="mt-1 text-sm text-emerald-700">{bnSubtitle}</p>
        </div>

        {usage && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-white px-3.5 py-2 text-xs shadow-sm">
            {usage.plan === "PRO" ? (
              <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-700">
                <Crown className="h-4 w-4 text-amber-500" />
                PRO • আনলিমিটেড অ্যাক্সেস
              </span>
            ) : (
              <>
                <span className="font-semibold text-slate-600">
                  আজকের ফ্রি লিমিট: {usage.remaining}/{usage.limit} বাকি
                </span>
                <Link
                  href="/pricing"
                  className="rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-700"
                >
                  Upgrade PRO
                </Link>
              </>
            )}
          </div>
        )}
      </div>

      {children}
    </div>
  );
}
