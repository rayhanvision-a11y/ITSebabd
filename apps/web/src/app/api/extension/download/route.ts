import { NextResponse } from "next/server";
import zlib from "node:zlib";

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZip(files: { name: string; content: string }[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, "utf8");
    const rawBuf = Buffer.from(file.content, "utf8");
    const compBuf = zlib.deflateRawSync(rawBuf);
    const crc = crc32(rawBuf);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0, 6); // flags
    local.writeUInt16LE(8, 8); // compression: deflate
    local.writeUInt16LE(0, 10); // mod time
    local.writeUInt16LE(0x5421, 12); // mod date
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compBuf.length, 18);
    local.writeUInt32LE(rawBuf.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28); // extra len

    localParts.push(local, nameBuf, compBuf);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4); // version made by
    central.writeUInt16LE(20, 6); // version needed
    central.writeUInt16LE(0, 8); // flags
    central.writeUInt16LE(8, 10); // deflate
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x5421, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compBuf.length, 20);
    central.writeUInt32LE(rawBuf.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);

    centralParts.push(central, nameBuf);
    offset += 30 + nameBuf.length + compBuf.length;
  }

  const centralSize = centralParts.reduce((s, b) => s + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

const MANIFEST_JSON = JSON.stringify(
  {
    manifest_version: 3,
    name: "ITSebaBD Job Autofill",
    version: "1.0.0",
    description:
      "Teletalk, PSC ও সরকারি চাকরির ফর্ম ১-ক্লিকে অটো-ফিল করার অফিসিয়াল Chrome Extension।",
    permissions: ["activeTab", "scripting", "storage", "tabs"],
    action: {
      default_popup: "popup.html",
      default_title: "ITSebaBD Job Autofill",
    },
  },
  null,
  2
);

const POPUP_HTML = `<!doctype html>
<html lang="bn">
<head>
  <meta charset="utf-8" />
  <title>ITSebaBD Job Autofill</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; width: 340px; margin: 0; padding: 14px; background: #f8fafc; color: #0f172a; }
    .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
    .title { font-size: 15px; font-weight: 800; color: #047857; }
    .badge { font-size: 10px; font-weight: 700; background: #d1fae5; color: #065f46; padding: 2px 8px; border-radius: 999px; }
    .btn { width: 100%; border: none; border-radius: 10px; padding: 9px 12px; font-size: 12px; font-weight: 700; cursor: pointer; margin-bottom: 8px; }
    .btn-primary { background: #059669; color: #fff; }
    .btn-primary:hover { background: #047857; }
    .btn-secondary { background: #e0e7ff; color: #3730a3; }
    .btn-secondary:hover { background: #c7d2fe; }
    textarea { width: 100%; box-sizing: border-box; height: 110px; border: 1px solid #cbd5e1; border-radius: 10px; padding: 8px; font-size: 11px; font-family: monospace; background: #fff; }
    .status { font-size: 11px; margin-top: 6px; color: #475569; min-height: 16px; }
    label { display: block; font-size: 11px; font-weight: 700; margin: 6px 0 4px; color: #334155; }
  </style>
</head>
<body>
  <div class="header">
    <span class="title">ITSebaBD Autofill</span>
    <span class="badge">v1.0</span>
  </div>

  <button id="syncBtn" class="btn btn-secondary">🔄 ITSebaBD ট্যাব থেকে প্রোফাইল আনুন</button>
  <button id="fillBtn" class="btn btn-primary">⚡ এই ফর্মে Autofill করুন</button>

  <label for="jsonBox">প্রোফাইল ডাটা (JSON):</label>
  <textarea id="jsonBox" placeholder='{"name":"...","father":"...","mother":"...","dob":"...","nid":"...","phone":"..."}'></textarea>
  <div id="status" class="status">প্রস্তুত।</div>

  <script src="popup.js"></script>
</body>
</html>`;

const POPUP_JS = `const jsonBox = document.getElementById("jsonBox");
const statusEl = document.getElementById("status");
const syncBtn = document.getElementById("syncBtn");
const fillBtn = document.getElementById("fillBtn");

function setStatus(msg, isErr) {
  statusEl.textContent = msg;
  statusEl.style.color = isErr ? "#dc2626" : "#047857";
}

chrome.storage.local.get(["itsebabdProfile"], (res) => {
  if (res.itsebabdProfile) {
    jsonBox.value = JSON.stringify(res.itsebabdProfile, null, 2);
  }
});

jsonBox.addEventListener("input", () => {
  try {
    const parsed = JSON.parse(jsonBox.value);
    chrome.storage.local.set({ itsebabdProfile: parsed });
    setStatus("প্রোফাইল সেভ হয়েছে।");
  } catch {}
});

syncBtn.addEventListener("click", async () => {
  try {
    const tabs = await chrome.tabs.query({});
    const target = tabs.find(
      (t) =>
        t.url &&
        (t.url.includes("localhost:3000") ||
          t.url.includes("it-sebabd.vercel.app") ||
          t.url.includes("itsebabd.com"))
    );
    if (!target || !target.id) {
      setStatus("ITSebaBD ওয়েবসাইট ট্যাব খোলা পাওয়া যায়নি।", true);
      return;
    }
    const results = await chrome.scripting.executeScript({
      target: { tabId: target.id },
      func: () => localStorage.getItem("itsebabd_autofill_active"),
    });
    const raw = results?.[0]?.result;
    if (!raw) {
      setStatus("সাইটে কোনো প্রোফাইল সেভ করা নেই।", true);
      return;
    }
    const parsed = JSON.parse(raw);
    jsonBox.value = JSON.stringify(parsed, null, 2);
    chrome.storage.local.set({ itsebabdProfile: parsed });
    setStatus("সফলভাবে প্রোফাইল সিঙ্ক হয়েছে!");
  } catch (e) {
    setStatus("সিঙ্ক করা যায়নি: " + (e?.message || "Error"), true);
  }
});

fillBtn.addEventListener("click", async () => {
  let profile;
  try {
    profile = JSON.parse(jsonBox.value);
  } catch {
    setStatus("সঠিক JSON প্রোফাইল দিন বা সিঙ্ক করুন।", true);
    return;
  }

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) return;

    const res = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      args: [profile],
      func: (data) => {
        const matchers = [
          { key: "name", patterns: ["applicant", "fullname", "full_name", "candidate", "name"] },
          { key: "father", patterns: ["father", "fname", "f_name"] },
          { key: "mother", patterns: ["mother", "mname", "m_name"] },
          { key: "dob", patterns: ["dob", "birth", "bdate", "date_of_birth"] },
          { key: "nid", patterns: ["nid", "national_id", "nationalid"] },
          { key: "phone", patterns: ["mobile", "phone", "cell", "contact"] },
          { key: "email", patterns: ["email", "e-mail", "mail"] },
          { key: "presentAddress", patterns: ["present", "c_address", "care_of"] },
          { key: "permanentAddress", patterns: ["permanent", "p_address"] },
          { key: "sscRoll", patterns: ["ssc_roll", "sscroll"] },
          { key: "hscRoll", patterns: ["hsc_roll", "hscroll"] },
        ];

        const inputs = Array.from(
          document.querySelectorAll("input:not([type=hidden]):not([type=file]):not([type=submit]):not([type=button]), textarea, select")
        );

        let filled = 0;
        for (const el of inputs) {
          const hint = [
            el.name,
            el.id,
            el.placeholder,
            el.getAttribute("aria-label"),
            el.closest("tr,div,td,label")?.innerText,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

          for (const m of matchers) {
            const val = data[m.key];
            if (!val) continue;
            if (m.patterns.some((p) => hint.includes(p))) {
              if (m.key === "name" && (hint.includes("father") || hint.includes("mother"))) continue;
              el.focus();
              el.value = val;
              el.dispatchEvent(new Event("input", { bubbles: true }));
              el.dispatchEvent(new Event("change", { bubbles: true }));
              filled++;
              break;
            }
          }
        }
        return filled;
      },
    });

    const count = res?.[0]?.result ?? 0;
    setStatus(\`সফলভাবে \${count}টি ফিল্ড পূরণ হয়েছে!\`);
  } catch (e) {
    setStatus("ফর্মে লেখা যায়নি: " + (e?.message || "Error"), true);
  }
});
`;

export async function GET() {
  const zipBuffer = buildZip([
    { name: "itsebabd-autofill/manifest.json", content: MANIFEST_JSON },
    { name: "itsebabd-autofill/popup.html", content: POPUP_HTML },
    { name: "itsebabd-autofill/popup.js", content: POPUP_JS },
  ]);

  return new NextResponse(new Uint8Array(zipBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="itsebabd-autofill-extension.zip"',
      "Cache-Control": "no-store",
    },
  });
}
