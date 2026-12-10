/**
 * Client-side Bangladesh NID OCR extractor using tesseract.js (Bangla + English).
 * Preprocesses the NID image (crops right-side text zone on front card to eliminate
 * photo & signature noise, boosts contrast + upscales), then parses structured fields:
 * Name (BN/EN), Father, Mother, DOB, NID No, and Address.
 */

export interface NidExtractedData {
  nameBn: string;
  nameEn: string;
  father: string;
  mother: string;
  dob: string;
  nidNo: string;
  address: string;
  rawText: string;
}

const BN_TO_EN_DIGITS: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

function bnDigitsToEn(str: string): string {
  return str.replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] ?? d);
}

function preprocessForOcr(
  imageUrl: string,
  cropFrontTextZone = false
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      // For Bangladesh NID front card, the photo & signature sit in the left ~26%
      // and the Govt header sits in the top ~28%. Cropping to the clean text area
      // prevents signature/photo noise from corrupting Name/Father/Mother lines.
      const sx = cropFrontTextZone ? Math.round(img.naturalWidth * 0.25) : 0;
      const sy = cropFrontTextZone ? Math.round(img.naturalHeight * 0.28) : 0;
      const sw = Math.max(1, img.naturalWidth - sx);
      const sh = Math.max(1, img.naturalHeight - sy);

      const targetW = Math.max(1200, Math.min(1800, sw * 2));
      const scale = targetW / sw;
      const w = Math.round(sw * scale);
      const h = Math.round(sh * scale);

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(imageUrl);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        // Grayscale + contrast boost to suppress yellow emblem watermark & deepen text
        let lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        lum = (lum - 128) * 1.5 + 134;
        if (lum > 198) lum = 255;
        else if (lum < 55) lum = 0;
        const v = Math.max(0, Math.min(255, lum));
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
      }
      ctx.putImageData(imgData, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(imageUrl);
    img.src = imageUrl;
  });
}

function cleanValue(val: string): string {
  return val
    .replace(/^[\s:;|\-–—.,'"`~]+/, "")
    .replace(/[\s|]+$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseBangladeshNidText(
  frontText: string,
  backText = ""
): NidExtractedData {
  const combinedRaw = [frontText.trim(), backText.trim()]
    .filter(Boolean)
    .join("\n\n--- ব্যাক সাইড ---\n\n");

  const lines = frontText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let nameBn = "";
  let nameEn = "";
  let father = "";
  let mother = "";
  let dob = "";
  let nidNo = "";
  let address = "";

  // 1. NID Number (10, 13, or 17 digits — handles spaces like "641 664 6823")
  const enFront = bnDigitsToEn(frontText);
  const nidLabelMatch = enFront.match(
    /(?:ID\s*NO|NID\s*No|NID\s*Number|National\s*ID)[\s:.\-]*([0-9\s]{10,22})/i
  );
  if (nidLabelMatch) {
    const digits = nidLabelMatch[1].replace(/\D/g, "");
    if (digits.length >= 10) nidNo = digits.slice(0, 17);
  }
  if (!nidNo) {
    const standalone = enFront.match(
      /\b(\d{3}\s?\d{3}\s?\d{4}|\d{10}|\d{13}|\d{17})\b/
    );
    if (standalone) {
      nidNo = standalone[1].replace(/\D/g, "");
    }
  }

  // 2. Date of Birth (e.g. "06 Feb 1994", "31 Dec 1994", "06/02/1994")
  const dobMatch = enFront.match(
    /(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4})/i
  );
  if (dobMatch) {
    dob = dobMatch[1].trim();
  }

  // 3. Flexible non-anchored label matching (tolerates leading noise/symbols from OCR)
  let nameBnIdx = -1;
  let nameEnIdx = -1;
  let fatherIdx = -1;
  let motherIdx = -1;
  let dobIdx = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (dobIdx === -1 && /(?:Date\s*of\s*Birth|Birth|জন্ম\s*তারিখ)/i.test(line)) {
      dobIdx = i;
    }

    if (!nameBn) {
      const m = line.match(/(?:^|\s)নাম[\s:।\-]*(.*)$/);
      if (m) {
        nameBn = cleanValue(m[1]) || cleanValue(lines[i + 1] ?? "");
        nameBnIdx = i;
        continue;
      }
    }

    if (!nameEn) {
      const m = line.match(/(?:Name|Narne|Nane)[\s:;.\-]*(.*)$/i);
      if (m) {
        const val = cleanValue(m[1]).replace(/[^A-Za-z.\-\s]/g, "").trim();
        if (val.length >= 3) {
          nameEn = cleanValue(val);
          nameEnIdx = i;
          continue;
        }
      }
    }

    if (!father) {
      const m = line.match(/(?:পিতা|পিত|স্বামী|Father)[\s:।\-]*(.*)$/i);
      if (m) {
        father = cleanValue(m[1]) || cleanValue(lines[i + 1] ?? "");
        fatherIdx = i;
        continue;
      }
    }

    if (!mother) {
      const m = line.match(/(?:মাতা|মাত|Mother)[\s:।\-]*(.*)$/i);
      if (m) {
        mother = cleanValue(m[1]) || cleanValue(lines[i + 1] ?? "");
        motherIdx = i;
        continue;
      }
    }
  }

  // 4. Fallback for English Name (any multi-word English text before Date of Birth)
  if (!nameEn) {
    for (let i = 0; i < lines.length; i++) {
      if (dobIdx !== -1 && i >= dobIdx) break;
      const cleaned = lines[i]
        .replace(/^(?:Name|Narne|Nane)[\s:;.\-]*/i, "")
        .replace(/[^A-Za-z.\-\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (
        cleaned.length >= 5 &&
        /[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(cleaned) &&
        !/government|republic|bangladesh|national|card|date|birth|nid/i.test(
          cleaned
        )
      ) {
        nameEn = cleaned;
        nameEnIdx = i;
        break;
      }
    }
  }

  // 5. Positional fallback for Father & Mother (lines between Name and Date of Birth)
  if (!father || !mother) {
    const startIdx = Math.max(nameBnIdx, nameEnIdx) + 1;
    const endIdx = dobIdx !== -1 ? dobIdx : lines.length;
    const between: string[] = [];
    for (let i = Math.max(0, startIdx); i < endIdx; i++) {
      if (i === nameBnIdx || i === nameEnIdx || i === fatherIdx || i === motherIdx) {
        continue;
      }
      const l = cleanValue(
        lines[i].replace(/^(?:পিতা|পিত|স্বামী|মাতা|মাত|Father|Mother)[\s:।\-]*/i, "")
      );
      // Likely a Bangla/English name line (not a date or ID number)
      if (l.length >= 3 && !/\d{4}/.test(l)) {
        between.push(l);
      }
    }
    if (!father && between.length >= 1) father = between[0];
    if (!mother && between.length >= 2) mother = between[1];
    else if (!mother && father && between.length === 1 && between[0] !== father) {
      mother = between[0];
    }
  }

  // 6. Address from back side (if uploaded)
  if (backText.trim()) {
    const addrMatch = backText.match(
      /ঠিকানা[\s:।\-]*([\s\S]+?)(?:রক্তের\s*গ্রুপ|Blood\s*Group|প্রদানের\s*তারিখ|Issue\s*Date|$)/i
    );
    if (addrMatch) {
      address = cleanValue(addrMatch[1].replace(/\r?\n/g, ", "));
    } else {
      address = cleanValue(backText.replace(/\r?\n/g, ", "));
    }
  }

  return {
    nameBn,
    nameEn,
    father,
    mother,
    dob,
    nidNo,
    address,
    rawText: combinedRaw,
  };
}

export async function extractNidSoftCopy(
  frontUrl: string | null,
  backUrl: string | null,
  onProgress?: (status: string, pct: number) => void
): Promise<NidExtractedData> {
  const { createWorker } = await import("tesseract.js");

  onProgress?.("OCR ইঞ্জিন (বাংলা + English) লোড হচ্ছে...", 10);
  const worker = await createWorker("ben+eng", 1, {
    logger: (m) => {
      if (m.status === "recognizing text" && typeof m.progress === "number") {
        onProgress?.(
          "NID থেকে তথ্য পড়া হচ্ছে...",
          Math.round(25 + m.progress * 65)
        );
      }
    },
  });

  try {
    let frontText = "";
    let backText = "";

    if (frontUrl) {
      onProgress?.("ফ্রন্ট সাইড (টেক্সট অংশ) প্রসেস হচ্ছে...", 20);
      const preFront = await preprocessForOcr(frontUrl, true);
      const res = await worker.recognize(preFront);
      frontText = res.data.text ?? "";
    }

    if (backUrl) {
      onProgress?.("ব্যাক সাইড (ঠিকানা) পড়া হচ্ছে...", 80);
      const preBack = await preprocessForOcr(backUrl, false);
      const res = await worker.recognize(preBack);
      backText = res.data.text ?? "";
    }

    onProgress?.("সম্পন্ন!", 100);
    return parseBangladeshNidText(frontText, backText);
  } finally {
    await worker.terminate();
  }
}
