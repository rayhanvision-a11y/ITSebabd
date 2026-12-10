/**
 * Client-side Bangladesh NID OCR extractor using tesseract.js (Bangla + English).
 * Preprocesses the NID image (high-contrast grayscale + upscale) to boost OCR accuracy,
 * then parses structured fields: Name (BN/EN), Father, Mother, DOB, NID No, and Address.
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

function preprocessForOcr(imageUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      // Upscale to ~1400px wide for crisp Bangla & English text recognition
      const targetW = Math.max(1200, Math.min(1800, img.naturalWidth * 2));
      const scale = targetW / Math.max(1, img.naturalWidth);
      const w = Math.round(img.naturalWidth * scale);
      const h = Math.round(img.naturalHeight * scale);

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(imageUrl);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        // Grayscale + mild contrast boost to suppress watermark and deepen text
        let lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        lum = (lum - 128) * 1.45 + 132;
        if (lum > 205) lum = 255;
        else if (lum < 50) lum = 0;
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
    .replace(/^[\s:;|\-–—.]+/, "")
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
    const standalone = enFront.match(/\b(\d{3}\s?\d{3}\s?\d{4}|\d{10}|\d{13}|\d{17})\b/);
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

  // 3. Line-based Bangla & English field parsing
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (!nameBn && /^নাম[\s:।\-]*/.test(line)) {
      const rest = cleanValue(line.replace(/^নাম[\s:।\-]*/, ""));
      nameBn = rest || cleanValue(lines[i + 1] ?? "");
    } else if (!nameEn && /^Name[\s:\-]*/i.test(line)) {
      const rest = cleanValue(line.replace(/^Name[\s:\-]*/i, ""));
      nameEn = rest || cleanValue(lines[i + 1] ?? "");
    } else if (!father && /^(?:পিতা|স্বামী|Father)[\s:।\-]*/i.test(line)) {
      const rest = cleanValue(line.replace(/^(?:পিতা|স্বামী|Father)[\s:।\-]*/i, ""));
      father = rest || cleanValue(lines[i + 1] ?? "");
    } else if (!mother && /^(?:মাতা|Mother)[\s:।\-]*/i.test(line)) {
      const rest = cleanValue(line.replace(/^(?:মাতা|Mother)[\s:।\-]*/i, ""));
      mother = rest || cleanValue(lines[i + 1] ?? "");
    }
  }

  // Fallback for English name if "Name:" label was missed
  if (!nameEn) {
    const candidate = lines.find(
      (l) =>
        /^[A-Za-z.\s]{5,50}$/.test(l) &&
        !/government|republic|bangladesh|national|card|date|birth|nid/i.test(l)
    );
    if (candidate) nameEn = cleanValue(candidate);
  }

  // 4. Address from back side (if uploaded)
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
        onProgress?.("NID থেকে তথ্য পড়া হচ্ছে...", Math.round(25 + m.progress * 65));
      }
    },
  });

  try {
    let frontText = "";
    let backText = "";

    if (frontUrl) {
      onProgress?.("ফ্রন্ট সাইড প্রসেস হচ্ছে...", 20);
      const preFront = await preprocessForOcr(frontUrl);
      const res = await worker.recognize(preFront);
      frontText = res.data.text ?? "";
    }

    if (backUrl) {
      onProgress?.("ব্যাক সাইড (ঠিকানা) পড়া হচ্ছে...", 80);
      const preBack = await preprocessForOcr(backUrl);
      const res = await worker.recognize(preBack);
      backText = res.data.text ?? "";
    }

    onProgress?.("সম্পন্ন!", 100);
    return parseBangladeshNidText(frontText, backText);
  } finally {
    await worker.terminate();
  }
}
