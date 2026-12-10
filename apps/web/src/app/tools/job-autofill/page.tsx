"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Copy,
  Check,
  Download,
  Plus,
  Trash2,
  Bookmark,
  Puzzle,
  Sparkles,
} from "lucide-react";
import { ToolShell } from "@/components/ToolShell";

const FIELDS = [
  { key: "name", label: "Applicant Name (English)" },
  { key: "father", label: "Father's Name" },
  { key: "mother", label: "Mother's Name" },
  { key: "dob", label: "Date of Birth (DD-MM-YYYY)" },
  { key: "nid", label: "NID / Birth Reg Number" },
  { key: "phone", label: "Mobile Number" },
  { key: "email", label: "Email Address" },
  { key: "presentAddress", label: "Present Address" },
  { key: "permanentAddress", label: "Permanent Address" },
  { key: "sscRoll", label: "SSC Roll" },
  { key: "hscRoll", label: "HSC Roll" },
] as const;

type ProfileData = Record<string, string>;

interface SavedProfile {
  id: string;
  label: string;
  data: ProfileData;
}

const DEFAULT_DATA: ProfileData = {
  name: "MEHADI HASSAN FYSAL",
  father: "MD. SIRAJUL ISLAM",
  mother: "MST. FATEMA BEGUM",
  dob: "31-12-1994",
  nid: "6416646823",
  phone: "01700000000",
  email: "applicant@example.com",
  presentAddress: "Mirpur-10, Dhaka-1216",
  permanentAddress: "Mirpur-10, Dhaka-1216",
  sscRoll: "",
  hscRoll: "",
};

const STORAGE_LIST_KEY = "itsebabd_autofill_profiles";
const STORAGE_ACTIVE_KEY = "itsebabd_autofill_active";

function buildBookmarkletHref(data: ProfileData) {
  const json = JSON.stringify(data);
  const code = `(function(){var d=${json};var m=[{k:"name",p:["applicant","fullname","full_name","candidate","name"]},{k:"father",p:["father","fname","f_name"]},{k:"mother",p:["mother","mname","m_name"]},{k:"dob",p:["dob","birth","bdate","date_of_birth"]},{k:"nid",p:["nid","national_id","nationalid"]},{k:"phone",p:["mobile","phone","cell","contact"]},{k:"email",p:["email","e-mail","mail"]},{k:"presentAddress",p:["present","c_address","care_of"]},{k:"permanentAddress",p:["permanent","p_address"]},{k:"sscRoll",p:["ssc_roll","sscroll"]},{k:"hscRoll",p:["hsc_roll","hscroll"]}];var els=document.querySelectorAll("input:not([type=hidden]):not([type=file]):not([type=submit]):not([type=button]),textarea,select");var c=0;els.forEach(function(el){var h=[el.name,el.id,el.placeholder,el.getAttribute("aria-label"),el.closest("tr,div,td,label")?el.closest("tr,div,td,label").innerText:""].filter(Boolean).join(" ").toLowerCase();for(var i=0;i<m.length;i++){var item=m[i];var v=d[item.k];if(!v)continue;if(item.p.some(function(x){return h.indexOf(x)!==-1;})){if(item.k==="name"&&(h.indexOf("father")!==-1||h.indexOf("mother")!==-1))continue;el.focus();el.value=v;el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));c++;break;}}});alert("ITSebaBD Autofill: "+c+"টি ফিল্ড পূরণ হয়েছে!");})();`;
  return `javascript:${encodeURIComponent(code)}`;
}

export default function JobAutofillPage() {
  const [profiles, setProfiles] = useState<SavedProfile[]>([
    { id: "default-1", label: "ডিফল্ট প্রার্থী", data: DEFAULT_DATA },
  ]);
  const [activeId, setActiveId] = useState<string>("default-1");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newProfileName, setNewProfileName] = useState("");

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const raw = localStorage.getItem(STORAGE_LIST_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as SavedProfile[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setProfiles(parsed);
            setActiveId(parsed[0].id);
          }
        }
      } catch {
        // ignore invalid storage
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeId) ?? profiles[0],
    [profiles, activeId]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LIST_KEY, JSON.stringify(profiles));
      if (activeProfile) {
        localStorage.setItem(
          STORAGE_ACTIVE_KEY,
          JSON.stringify(activeProfile.data)
        );
      }
    } catch {
      // ignore storage quota errors
    }
  }, [profiles, activeProfile]);

  const updateField = (key: string, value: string) => {
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === activeProfile.id
          ? { ...p, data: { ...p.data, [key]: value } }
          : p
      )
    );
  };

  const addProfile = () => {
    const label = newProfileName.trim() || `কাস্টমার #${profiles.length + 1}`;
    const id = `prof-${Date.now()}`;
    setProfiles((prev) => [...prev, { id, label, data: { ...DEFAULT_DATA } }]);
    setActiveId(id);
    setNewProfileName("");
  };

  const deleteProfile = (id: string) => {
    if (profiles.length <= 1) return;
    const next = profiles.filter((p) => p.id !== id);
    setProfiles(next);
    if (activeId === id) {
      setActiveId(next[0].id);
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const bookmarkletHref = useMemo(
    () => buildBookmarkletHref(activeProfile?.data ?? DEFAULT_DATA),
    [activeProfile]
  );

  return (
    <ToolShell
      title="Jobs Autofill Profile & Extension"
      bnSubtitle="চাকরির ফর্ম (Teletalk/PSC) ১-ক্লিকে অটো-ফিল করুন — Chrome Extension, Bookmarklet ও মাল্টি-প্রোফাইল সাপোর্ট সহ"
      badge="PRO Tool • Extension + Bookmarklet"
    >
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Saved Profiles Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                সেভ করা কাস্টমার প্রোফাইল ({profiles.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                একটিভ প্রোফাইলটি অটোমেটিক Chrome Extension ও Bookmarklet-এ সিঙ্ক হয়ে থাকে।
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                placeholder="নতুন প্রোফাইলের নাম..."
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={addProfile}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" /> নতুন প্রোফাইল
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {profiles.map((p) => {
              const active = p.id === activeProfile.id;
              return (
                <div
                  key={p.id}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold transition ${active
                      ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveId(p.id)}
                    className="cursor-pointer"
                  >
                    {p.label}
                  </button>
                  {profiles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteProfile(p.id)}
                      title="Delete profile"
                      className="text-rose-500 hover:text-rose-700"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Fields Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              প্রার্থীর তথ্য ({activeProfile.label})
            </h2>
            <button
              type="button"
              onClick={() =>
                copyText("ALL_JSON", JSON.stringify(activeProfile.data, null, 2))
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              {copiedKey === "ALL_JSON" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" /> JSON কপি হয়েছে!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Extension JSON কপি করুন
                </>
              )}
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <div key={f.key}>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {f.label}
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    value={activeProfile.data[f.key] ?? ""}
                    onChange={(e) => updateField(f.key, e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      copyText(f.key, activeProfile.data[f.key] ?? "")
                    }
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {copiedKey === f.key ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Two Ways to Autofill: Chrome Extension + Bookmarklet */}
        <div className="grid gap-5 md:grid-cols-2">
          {/* Chrome Extension Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6 dark:border-emerald-900/60 dark:bg-emerald-950/20">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">
                <Puzzle className="h-3.5 w-3.5" /> অফিসিয়াল Chrome Extension
              </div>
              <h3 className="mt-3 text-base font-extrabold text-slate-900 dark:text-slate-100">
                ITSebaBD Job Autofill Extension (.zip)
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                এই Extension-টি Chrome-এ যোগ করলে Teletalk বা যেকোনো সরকারি চাকরির ফর্ম ১-ক্লিকে পূরণ করতে পারবেন।
              </p>

              <ol className="mt-3 list-decimal space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
                <li>নিচের বাটন থেকে `.zip` ফাইল ডাউনলোড করে Extract করুন।</li>
                <li>Chrome-এ `chrome://extensions` খুলে <b>Developer mode</b> অন করুন।</li>
                <li><b>Load unpacked</b> ক্লিক করে Extract করা ফোল্ডারটি দিন।</li>
                <li>Teletalk ফরমে গিয়ে Extension খুলে <b>Autofill</b> চাপুন!</li>
              </ol>
            </div>

            <a
              href="/api/extension/download"
              download="itsebabd-autofill-extension.zip"
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              <Download className="h-4 w-4" /> Chrome Extension ডাউনলোড করুন (.zip)
            </a>
          </div>

          {/* Bookmarklet Card (No Extension Needed) */}
          <div className="flex flex-col justify-between rounded-2xl border border-indigo-200 bg-indigo-50/50 p-6 dark:border-indigo-900/60 dark:bg-indigo-950/20">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200">
                <Bookmark className="h-3.5 w-3.5" /> Extension ছাড়াই (Bookmarklet)
              </div>
              <h3 className="mt-3 text-base font-extrabold text-slate-900 dark:text-slate-100">
                ড্র্যাগ-অ্যান্ড-ড্রপ Autofill বাটন
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                কোনো Extension ইনস্টল ছাড়াই নিচের বাটনটি টেনে আপনার Chrome-এর <b>Bookmarks Bar</b>-এ রাখুন। ফর্ম খুলে বুকমার্কে ক্লিক করলেই সব ঘর পূরণ হবে।
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <a
                  href={bookmarkletHref}
                  onClick={(e) => {
                    e.preventDefault();
                    alert(
                      "এই বাটনটি ক্লিক না করে মাউস দিয়ে টেনে আপনার ব্রাউজারের Bookmarks Bar-এ ছেড়ে দিন!"
                    );
                  }}
                  className="inline-flex cursor-grab items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
                >
                  <Sparkles className="h-3.5 w-3.5" /> ⚡ Teletalk Autofill (টেনে Bookmarks-এ নিন)
                </a>

                <button
                  type="button"
                  onClick={() => copyText("BOOKMARKLET", bookmarkletHref)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300"
                >
                  {copiedKey === "BOOKMARKLET" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" /> কপি হয়েছে!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> স্ক্রিপ্ট কপি
                    </>
                  )}
                </button>
              </div>
            </div>

            <p className="mt-4 text-[11px] text-slate-500 dark:text-slate-400">
              টিপস: Bookmarks Bar না দেখালে Chrome-এ <code>Ctrl + Shift + B</code> চাপুন।
            </p>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
