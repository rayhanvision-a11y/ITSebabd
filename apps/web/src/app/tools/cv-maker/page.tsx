"use client";

import { useState } from "react";
import { Printer, Upload } from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

export default function CvMakerPage() {
  const [name, setName] = useState("MD. RAHIM UDDIN");
  const [title, setTitle] = useState("Office Executive & Computer Operator");
  const [phone, setPhone] = useState("+880 1700-000000");
  const [email, setEmail] = useState("rahim.example@gmail.com");
  const [address, setAddress] = useState("Mirpur-10, Dhaka-1216, Bangladesh");
  const [objective, setObjective] = useState(
    "Seeking a challenging position in a reputed organization where I can utilize my computer skills, administrative experience, and dedication to contribute effectively."
  );
  const [experience, setExperience] = useState(
    "Computer Operator — ABC Digital Studio (2022 – Present)\n• Managed document formatting, NID/Passport processing, and client support."
  );
  const [education, setEducation] = useState(
    "BSS (Honours) — National University (2021)\nHSC (Humanities) — Dhaka Board (2017)"
  );
  const [skills, setSkills] = useState(
    "MS Word, Excel, PowerPoint, Adobe Photoshop, Bangla & English Typing, Online Application Processing"
  );
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoUrl(URL.createObjectURL(file));
  };

  return (
    <ToolShell
      title="CV & Resume Maker"
      bnSubtitle="চাকরির জন্য প্রফেশনাল A4 সিভি তৈরি ও PDF প্রিন্ট"
      badge="Free • Instant Print / PDF"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Form */}
        <div className="no-print space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800">CV Details</h2>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
              <Upload className="h-3.5 w-3.5" />
              {photoUrl ? "Change Photo" : "Add Photo"}
              <input
                type="file"
                accept="image/*"
                onChange={handlePhoto}
                className="hidden"
              />
            </label>
          </div>

          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full Name"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Job Title / Headline"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Address"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            placeholder="Career Objective"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            placeholder="Work Experience"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            value={education}
            onChange={(e) => setEducation(e.target.value)}
            placeholder="Education"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            placeholder="Skills"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />

          <button
            onClick={() => window.print()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-amber-700"
          >
            <Printer className="h-4 w-4" />
            Print / Save as PDF (A4)
          </button>
        </div>

        {/* Live A4 Preview */}
        <div className="lg:col-span-7">
          <div className="mx-auto min-h-[820px] w-full max-w-[720px] rounded-xl border border-slate-200 bg-white p-10 shadow-sm print:border-0 print:p-0 print:shadow-none">
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-6">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                  {name}
                </h2>
                <p className="mt-1 text-sm font-semibold text-indigo-700">
                  {title}
                </p>
                <div className="mt-3 space-y-0.5 text-xs text-slate-600">
                  <p>{phone} • {email}</p>
                  <p>{address}</p>
                </div>
              </div>
              {photoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoUrl}
                  alt="Profile"
                  className="h-28 w-24 rounded-md border border-slate-300 object-cover"
                />
              )}
            </div>

            <div className="mt-6 space-y-5 text-sm text-slate-800">
              <section>
                <h3 className="border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Career Objective
                </h3>
                <p className="mt-2 leading-relaxed">{objective}</p>
              </section>

              <section>
                <h3 className="border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Work Experience
                </h3>
                <p className="mt-2 whitespace-pre-line leading-relaxed">
                  {experience}
                </p>
              </section>

              <section>
                <h3 className="border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Education
                </h3>
                <p className="mt-2 whitespace-pre-line leading-relaxed">
                  {education}
                </p>
              </section>

              <section>
                <h3 className="border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Skills
                </h3>
                <p className="mt-2 leading-relaxed">{skills}</p>
              </section>
            </div>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
