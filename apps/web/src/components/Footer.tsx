import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export function Footer() {
  return (
    <footer className="no-print mt-auto border-t border-slate-800 bg-[#0b1120] py-10 text-slate-400">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
        <div>
          <BrandLogo dark />
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            বাংলাদেশের কম্পিউটার দোকান, ফটো স্টুডিও এবং অনলাইন সার্ভিস
            প্রদানকারীদের জন্য পূর্ণাঙ্গ ডিজিটাল টুলস প্ল্যাটফর্ম।
          </p>
        </div>

        <div className="text-xs">
          <h3 className="mb-3 font-bold text-white">জনপ্রিয় টুলস</h3>
          <ul className="space-y-2">
            <li>
              <Link href="/tools/id-card-layout" className="hover:text-emerald-400">
                NID প্রিন্ট রেডি
              </Link>
            </li>
            <li>
              <Link href="/tools/passport-photo" className="hover:text-emerald-400">
                পাসপোর্ট ফটো স্টুডিও
              </Link>
            </li>
            <li>
              <Link href="/tools/document-scan" className="hover:text-emerald-400">
                A4 প্রিন্ট রেডি
              </Link>
            </li>
            <li>
              <Link href="/tools/cv-maker" className="hover:text-emerald-400">
                সিভি মেকার
              </Link>
            </li>
          </ul>
        </div>

        <div className="text-xs">
          <h3 className="mb-3 font-bold text-white">অন্যান্য</h3>
          <ul className="space-y-2">
            <li>
              <Link href="/pricing" className="hover:text-emerald-400">
                প্যাকেজ ও প্রাইসিং
              </Link>
            </li>
            <li>
              <Link href="/tools/important-links" className="hover:text-emerald-400">
                গুরুত্বপূর্ণ লিংকসমূহ
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-emerald-400">
                সাইন ইন / অ্যাকাউন্ট
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-7xl border-t border-slate-800 px-4 pt-6 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
        © 2026 ITSebaBD — All rights reserved.
      </div>
    </footer>
  );
}
