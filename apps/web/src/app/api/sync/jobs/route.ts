import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST() {
  let added = 0;

  // Attempt live fetch from BD Teletalk / public job feed
  try {
    const res = await fetch("https://alljobs.teletalk.com.bd/bn/", {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(8000),
    });

    if (res.ok) {
      const html = await res.text();
      // Extract circular links if present
      const matches = [
        ...html.matchAll(
          /<a[^>]+href="(https?:\/\/[^"]*teletalk\.com\.bd[^"]*)"[^>]*>([^<]{5,80})<\/a>/gi
        ),
      ];

      for (const m of matches.slice(0, 20)) {
        const url = m[1].trim();
        const org = m[2].replace(/\s+/g, " ").trim();
        if (!org || org.length < 4) continue;

        const exists = await prisma.jobCircular.findFirst({ where: { url } });
        if (!exists) {
          await prisma.jobCircular.create({
            data: {
              org,
              post: "সরকারি নিয়োগ বিজ্ঞপ্তি (Auto-Synced)",
              vacancies: "উল্লেখ নেই",
              category: "সরকারি",
              deadline: "চলমান",
              url,
              noticeUrl: url,
            },
          });
          added++;
        }
      }
    }
  } catch {
    // Live portal unreachable or timed out; keep existing circulars intact
  }

  const total = await prisma.jobCircular.count();
  return NextResponse.json({ ok: true, added, total });
}
