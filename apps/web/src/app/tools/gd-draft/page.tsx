"use client";

import { useState } from "react";
import { Printer, Download } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

export default function GdDraftPage() {
  const [thana, setThana] = useState("মিরপুর মডেল থানা, ডিএমপি, ঢাকা");
  const [applicant, setApplicant] = useState("মোঃ মেহেদী হাসান ফয়সাল");
  const [father, setFather] = useState("মোঃ সিরাজুল ইসলাম");
  const [address, setAddress] = useState("মিরপুর-১০, ঢাকা-১২১৬");
  const [phone, setPhone] = useState("01700-000000");
  const [lostItem, setLostItem] = useState(
    "জাতীয় পরিচয়পত্র (NID নং: 6416646823) এবং মূল এসএসসি সনদপত্র"
  );
  const [placeDate, setPlaceDate] = useState(
    "মিরপুর-১০ গোলচত্বর এলাকায়, তারিখ: ০৭/১২/২০২৬"
  );

  const downloadDoc = () => {
    const html = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'>
      <head><meta charset='utf-8'><title>সাধারণ ডায়েরি (GD)</title></head>
      <body style="font-family: 'Nikosh', Arial, sans-serif; line-height: 1.8;">
        <p>বরাবর,<br/>অফিসার ইনচার্জ (ওসি),<br/>${thana}</p>
        <p><strong>বিষয়: হারানো কাগজপত্র / মালামাল সংক্রান্তে সাধারণ ডায়েরি (জিডি) করার আবেদন।</strong></p>
        <p>জনাব,<br/>বিনীত নিবেদন এই যে, আমি ${applicant}, পিতা: ${father}, ঠিকানা: ${address}, মোবাইল: ${phone}। বিগত ${placeDate} তারিখে আমার ${lostItem} হারাইয়া গিয়াছে। অনেক খোঁজাখুঁজি করিয়াও উহা পাওয়া যায় নাই।</p>
        <p>অতএব, বিষয়টি আপনার থানায় সাধারণ ডায়েরিভুক্ত করিয়া প্রয়োজনীয় ব্যবস্থা গ্রহণের অনুরোধ জানাইতেছি।</p>
        <p style="margin-top:50px;">বিনীত,<br/>${applicant}<br/>মোবাইল: ${phone}</p>
      </body></html>
    `;
    const blob = new Blob(["\ufeff", html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "gd-application.doc";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ToolShell
      title="GD & Police Application Draft"
      bnSubtitle="হারানো NID, সার্টিফিকেট, পাসপোর্ট বা মোবাইলের জন্য সাধারণ ডায়েরি (জিডি)"
      badge="Court & Legal • A4 Print"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="no-print space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <input
            value={thana}
            onChange={(e) => setThana(e.target.value)}
            placeholder="থানার নাম"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <input
            value={applicant}
            onChange={(e) => setApplicant(e.target.value)}
            placeholder="আবেদনকারীর নাম"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <input
            value={father}
            onChange={(e) => setFather(e.target.value)}
            placeholder="পিতার নাম"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="ঠিকানা"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="মোবাইল নম্বর"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <textarea
            rows={2}
            value={lostItem}
            onChange={(e) => setLostItem(e.target.value)}
            placeholder="হারানো জিনিসের বিবরণ"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <input
            value={placeDate}
            onChange={(e) => setPlaceDate(e.target.value)}
            placeholder="স্থান ও তারিখ"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => window.print()}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Printer className="h-4 w-4" />
              Print GD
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

        <div className="lg:col-span-7">
          <div className="mx-auto max-w-[700px] rounded-xl border border-slate-300 bg-white p-10 text-sm leading-8 text-slate-800 shadow-sm print:border-0 print:shadow-none">
            <p>
              বরাবর,
              <br />
              অফিসার ইনচার্জ (ওসি),
              <br />
              {thana}
            </p>
            <p className="mt-4 font-bold">
              বিষয়: হারানো কাগজপত্র / মালামাল সংক্রান্তে সাধারণ ডায়েরি (জিডি) করার
              আবেদন।
            </p>
            <p className="mt-4 text-justify">
              জনাব,
              <br />
              বিনীত নিবেদন এই যে, আমি {applicant}, পিতা: {father}, ঠিকানা:{" "}
              {address}, মোবাইল: {phone}। বিগত {placeDate}-এ আমার {lostItem}{" "}
              হারাইয়া গিয়াছে। অনেক খোঁজাখুঁজি করিয়াও উহা পাওয়া যায় নাই।
            </p>
            <p className="mt-3 text-justify">
              অতএব, বিষয়টি আপনার থানায় সাধারণ ডায়েরিভুক্ত করিয়া প্রয়োজনীয় ব্যবস্থা
              গ্রহণের অনুরোধ জানাইতেছি।
            </p>
            <div className="mt-14">
              <p className="font-bold">বিনীত নিবেদক,</p>
              <p>{applicant}</p>
              <p>মোবাইল: {phone}</p>
            </div>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
