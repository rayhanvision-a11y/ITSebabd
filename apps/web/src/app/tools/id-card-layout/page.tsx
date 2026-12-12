"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { PDFDocument } from "pdf-lib";
import {
  CreditCard,
  Undo2,
  Redo2,
  RotateCw,
  Hand,
  Printer,
  Download,
  FileText,
  Trash2,
  Plus,
  Crop,
  Sparkles,
  Maximize2,
  RotateCcw,
  ArrowLeftRight,
  ZoomIn,
  ZoomOut,
  ImagePlus,
  ArrowLeft,
  Wand2,
  Copy,
  Eye,
  X,
  ScanText,
  Check,
  Send,
  FileUp,
} from "lucide-react";
import { NidCropModal } from "@/components/NidCropModal";
import { autoCropNidImage } from "@/lib/nidAutoCrop";
import { extractNidSoftCopy, type NidExtractedData } from "@/lib/nidOcr";
import { extractNidSetsFromPdf } from "@/lib/nidPdfExtract";

interface SideConfig {
  rawUrl: string;
  croppedUrl: string;
  rotation: number;
  saturation: number; // -100..100
  levels: number; // -100..100
  textDeepen: number; // 0..100
  cleaned: boolean;
  upscaled: boolean;
}

interface NidSet {
  id: string;
  front: SideConfig | null;
  back: SideConfig | null;
}

const DEFAULT_SIDE = (url: string): SideConfig => ({
  rawUrl: url,
  croppedUrl: url,
  rotation: 0,
  saturation: 0,
  levels: 0,
  textDeepen: 0,
  cleaned: false,
  upscaled: false,
});

const DPI = 300;
const MM_TO_PX = DPI / 25.4;
const CARD_W_MM = 85.6;
const CARD_H_MM = 54;

const PAPER_SIZES = [
  { id: "a4", label: "A4 (210×297 mm)", wMm: 210, hMm: 297 },
  { id: "letter", label: "Letter (216×279 mm)", wMm: 216, hMm: 279 },
  { id: "4r", label: "4R (102×152 mm)", wMm: 102, hMm: 152 },
] as const;

function renderProcessedSideToCanvas(
  side: SideConfig,
  canvas: HTMLCanvasElement
): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const targetW = Math.round(CARD_W_MM * MM_TO_PX);
      const targetH = Math.round(CARD_H_MM * MM_TO_PX);
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve();

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, targetW, targetH);

      const sat = 100 + side.saturation;
      const bright = 100 + side.levels * 0.4 + (side.cleaned ? 8 : 0);
      const cont =
        100 +
        Math.max(0, side.levels) * 0.45 +
        (side.cleaned ? 14 : 0) +
        (side.upscaled ? 10 : 0);

      ctx.save();
      ctx.filter = `saturate(${sat}%) brightness(${bright}%) contrast(${cont}%)`;
      ctx.translate(targetW / 2, targetH / 2);
      ctx.rotate((side.rotation * Math.PI) / 180);
      const isSwapped = side.rotation % 180 !== 0;
      const dw = isSwapped ? targetH : targetW;
      const dh = isSwapped ? targetW : targetH;
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();

      if (side.textDeepen > 0 || side.cleaned) {
        const imgData = ctx.getImageData(0, 0, targetW, targetH);
        const d = imgData.data;
        const deepenFactor = side.textDeepen / 100;
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (side.textDeepen > 0 && lum < 145) {
            const mult = Math.max(0.2, 1 - deepenFactor * 0.65);
            d[i] = d[i] * mult;
            d[i + 1] = d[i + 1] * mult;
            d[i + 2] = d[i + 2] * mult;
          }
          if (side.cleaned && lum > 215) {
            d[i] = Math.min(255, d[i] + 18);
            d[i + 1] = Math.min(255, d[i + 1] + 18);
            d[i + 2] = Math.min(255, d[i + 2] + 18);
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }
      resolve();
    };
    img.src = side.croppedUrl;
  });
}

function SideCanvasPreview({
  side,
  label,
}: {
  side: SideConfig;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (canvasRef.current) {
      renderProcessedSideToCanvas(side, canvasRef.current);
    }
  }, [side]);

  return (
    <div className="relative overflow-hidden rounded-lg border border-emerald-500/40 bg-white shadow">
      <canvas
        ref={canvasRef}
        aria-label={label}
        className="block h-auto w-full object-contain"
      />
    </div>
  );
}

export default function NidPrintReadyPage() {
  const [sets, setSets] = useState<NidSet[]>([
    { id: "set-1", front: null, back: null },
  ]);
  const [activeSetIdx, setActiveSetIdx] = useState(0);
  const [targetSide, setTargetSide] = useState<"both" | "front" | "back">(
    "both"
  );
  const [paperId, setPaperId] = useState<"a4" | "letter" | "4r">("a4");
  const [printLayout, setPrintLayout] = useState<"side-by-side" | "stacked">(
    "side-by-side"
  );
  const [copiesPerPage, setCopiesPerPage] = useState<number>(1);
  const [sheetModalUrls, setSheetModalUrls] = useState<string[]>([]);
  const [ocrOpen, setOcrOpen] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState({ status: "", pct: 0 });
  const [ocrData, setOcrData] = useState<NidExtractedData | null>(null);
  const [ocrCopiedKey, setOcrCopiedKey] = useState<string | null>(null);
  const [ocrSentToAutofill, setOcrSentToAutofill] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [printPreviewUrls, setPrintPreviewUrls] = useState<string[]>([]);
  const [cropModal, setCropModal] = useState<{
    side: "front" | "back";
    url: string;
  } | null>(null);

  const frontInputRef = useRef<HTMLInputElement | null>(null);
  const backInputRef = useRef<HTMLInputElement | null>(null);
  const addSetInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const nextSetIdRef = useRef(2);

  const activeSet = sets[activeSetIdx] ?? sets[0];

  // Auto-receive image sent from QR Print Inbox
  useEffect(() => {
    const id = setTimeout(async () => {
      try {
        const raw = sessionStorage.getItem("itsebabd_qr_transfer");
        if (!raw) return;
        sessionStorage.removeItem("itsebabd_qr_transfer");
        const parsed = JSON.parse(raw) as { url?: string };
        if (!parsed.url) return;
        const { croppedUrl } = await autoCropNidImage(parsed.url);
        setSets((prev) =>
          prev.map((s, idx) =>
            idx === 0
              ? { ...s, front: { ...DEFAULT_SIDE(parsed.url!), croppedUrl } }
              : s
          )
        );
      } catch {
        // ignore invalid transfer
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const isPdfFile = (file: File) =>
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

  const importPdfFile = async (file: File) => {
    setPdfLoading(true);
    try {
      const extracted = await extractNidSetsFromPdf(file);
      if (extracted.length === 0) {
        alert("PDF থেকে কোনো NID কার্ড পাওয়া যায়নি।");
        return;
      }
      const created: NidSet[] = extracted.map((item) => ({
        id: `set-${nextSetIdRef.current++}`,
        front: {
          ...DEFAULT_SIDE(item.frontRawUrl),
          croppedUrl: item.frontCroppedUrl,
        },
        back:
          item.backRawUrl && item.backCroppedUrl
            ? {
              ...DEFAULT_SIDE(item.backRawUrl),
              croppedUrl: item.backCroppedUrl,
            }
            : null,
      }));
      setSets((prev) => {
        const hasOnlyEmpty =
          prev.length === 1 && !prev[0].front && !prev[0].back;
        const base = hasOnlyEmpty ? [] : prev;
        const merged = [...base, ...created];
        setActiveSetIdx(merged.length - 1);
        return merged;
      });
    } catch {
      alert("PDF ফাইলটি পড়তে সমস্যা হয়েছে। অনুগ্রহ করে অন্য PDF চেষ্টা করুন।");
    } finally {
      setPdfLoading(false);
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    for (const file of files) {
      await importPdfFile(file);
    }
  };

  const handleUploadSide = async (
    e: React.ChangeEvent<HTMLInputElement>,
    side: "front" | "back"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    if (isPdfFile(file)) {
      await importPdfFile(file);
      return;
    }
    const rawUrl = URL.createObjectURL(file);
    const { croppedUrl } = await autoCropNidImage(rawUrl);
    setSets((prev) =>
      prev.map((s, idx) =>
        idx === activeSetIdx
          ? { ...s, [side]: { ...DEFAULT_SIDE(rawUrl), croppedUrl } }
          : s
      )
    );
  };

  const handleAddNewSet = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    e.target.value = "";
    const created: NidSet[] = [];
    for (const file of files) {
      if (isPdfFile(file)) {
        await importPdfFile(file);
        continue;
      }
      const rawUrl = URL.createObjectURL(file);
      const { croppedUrl } = await autoCropNidImage(rawUrl);
      const nextId = nextSetIdRef.current++;
      created.push({
        id: `set-${nextId}`,
        front: { ...DEFAULT_SIDE(rawUrl), croppedUrl },
        back: null,
      });
    }
    if (created.length > 0) {
      setSets((prev) => {
        const hasOnlyEmpty =
          prev.length === 1 && !prev[0].front && !prev[0].back;
        const base = hasOnlyEmpty ? [] : prev;
        const merged = [...base, ...created];
        setActiveSetIdx(merged.length - 1);
        return merged;
      });
    }
  };

  const runAutoCropSelected = async () => {
    const current = sets[activeSetIdx];
    if (!current) return;
    const nextFront =
      (targetSide === "both" || targetSide === "front") && current.front
        ? {
          ...current.front,
          croppedUrl: (await autoCropNidImage(current.front.rawUrl))
            .croppedUrl,
        }
        : current.front;
    const nextBack =
      (targetSide === "both" || targetSide === "back") && current.back
        ? {
          ...current.back,
          croppedUrl: (await autoCropNidImage(current.back.rawUrl))
            .croppedUrl,
        }
        : current.back;

    setSets((prev) =>
      prev.map((s, idx) =>
        idx === activeSetIdx ? { ...s, front: nextFront, back: nextBack } : s
      )
    );
  };

  const updateTargetSides = useCallback(
    (updater: (prev: SideConfig) => SideConfig) => {
      setSets((prev) =>
        prev.map((s, idx) => {
          if (idx !== activeSetIdx) return s;
          const next = { ...s };
          if ((targetSide === "both" || targetSide === "front") && next.front) {
            next.front = updater(next.front);
          }
          if ((targetSide === "both" || targetSide === "back") && next.back) {
            next.back = updater(next.back);
          }
          return next;
        })
      );
    },
    [activeSetIdx, targetSide]
  );

  const swapFrontBack = () => {
    setSets((prev) =>
      prev.map((s, idx) =>
        idx === activeSetIdx ? { ...s, front: s.back, back: s.front } : s
      )
    );
  };

  const resetSelectedSides = () => {
    updateTargetSides((side) => ({
      ...side,
      rotation: 0,
      saturation: 0,
      levels: 0,
      textDeepen: 0,
      cleaned: false,
      upscaled: false,
      croppedUrl: side.rawUrl,
    }));
  };

  const clearAllSets = () => {
    setSets([{ id: "set-1", front: null, back: null }]);
    setActiveSetIdx(0);
    setCopiesPerPage(1);
  };

  const duplicateSet = (idx: number) => {
    const src = sets[idx];
    if (!src) return;
    const nextId = nextSetIdRef.current++;
    const cloned: NidSet = {
      id: `set-${nextId}`,
      front: src.front ? { ...src.front } : null,
      back: src.back ? { ...src.back } : null,
    };
    setSets((prev) => [...prev, cloned]);
    setActiveSetIdx(sets.length);
  };

  const removeSet = (idx: number) => {
    if (sets.length <= 1) return;
    setSets((prev) => prev.filter((_, i) => i !== idx));
    setActiveSetIdx((prev) => Math.max(0, Math.min(prev, sets.length - 2)));
  };

  const openA4SheetPreview = async () => {
    const sheets = await buildPrintSheetPages();
    setSheetModalUrls(sheets.map((s) => s.toDataURL("image/png")));
  };

  const runNidOcrExtract = async () => {
    const frontUrl = activeSet?.front?.croppedUrl ?? null;
    const backUrl = activeSet?.back?.croppedUrl ?? null;
    if (!frontUrl && !backUrl) {
      alert("প্রথমে অন্তত NID-এর ফ্রন্ট বা ব্যাক ছবি আপলোড করুন।");
      return;
    }
    setOcrOpen(true);
    setOcrLoading(true);
    setOcrSentToAutofill(false);
    setOcrProgress({ status: "প্রস্তুত হচ্ছে...", pct: 5 });
    try {
      const result = await extractNidSoftCopy(frontUrl, backUrl, (status, pct) => {
        setOcrProgress({ status, pct });
      });
      setOcrData(result);
    } catch {
      setOcrProgress({ status: "ডাটা পড়তে সমস্যা হয়েছে, আবার চেষ্টা করুন।", pct: 0 });
    } finally {
      setOcrLoading(false);
    }
  };

  const copyOcrField = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setOcrCopiedKey(key);
    setTimeout(() => setOcrCopiedKey(null), 1500);
  };

  const formatAllOcrText = (d: NidExtractedData) =>
    [
      `নাম (বাংলা): ${d.nameBn || "-"}`,
      `Name (English): ${d.nameEn || "-"}`,
      `পিতা: ${d.father || "-"}`,
      `মাতা: ${d.mother || "-"}`,
      `Date of Birth: ${d.dob || "-"}`,
      `NID Number: ${d.nidNo || "-"}`,
      d.address ? `ঠিকানা: ${d.address}` : "",
    ]
      .filter(Boolean)
      .join("\n");

  const downloadOcrTxt = () => {
    if (!ocrData) return;
    const blob = new Blob([formatAllOcrText(ocrData)], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nid-softcopy-${ocrData.nidNo || "data"}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const sendOcrToJobAutofill = () => {
    if (!ocrData) return;
    const profilePayload = {
      name: ocrData.nameEn || ocrData.nameBn,
      father: ocrData.father,
      mother: ocrData.mother,
      dob: ocrData.dob,
      nid: ocrData.nidNo,
      phone: "",
      email: "",
      presentAddress: ocrData.address,
      permanentAddress: ocrData.address,
      sscRoll: "",
      hscRoll: "",
    };
    try {
      const listKey = "itsebabd_autofill_profiles";
      const existingRaw = localStorage.getItem(listKey);
      const existing = existingRaw ? JSON.parse(existingRaw) : [];
      const newEntry = {
        id: `nid-ocr-${nextSetIdRef.current++}`,
        label: ocrData.nameEn || ocrData.nameBn || "NID কাস্টমার",
        data: profilePayload,
      };
      const updated = Array.isArray(existing) ? [newEntry, ...existing] : [newEntry];
      localStorage.setItem(listKey, JSON.stringify(updated));
      localStorage.setItem("itsebabd_autofill_active", JSON.stringify(profilePayload));
      setOcrSentToAutofill(true);
    } catch {
      // ignore storage errors
    }
  };

  const activeReferenceSide: SideConfig | null =
    targetSide === "back"
      ? activeSet?.back ?? activeSet?.front ?? null
      : activeSet?.front ?? activeSet?.back ?? null;

  const paper = PAPER_SIZES.find((p) => p.id === paperId) ?? PAPER_SIZES[0];

  const MAX_NIDS_PER_PAGE = 6;
  const totalNidsToPrint =
    sets.filter((s) => s.front || s.back).length * Math.max(1, copiesPerPage);
  const totalPagesToPrint = Math.max(
    1,
    Math.ceil(totalNidsToPrint / MAX_NIDS_PER_PAGE)
  );

  const renderSingleSheetCanvas = async (
    pageSets: NidSet[]
  ): Promise<HTMLCanvasElement> => {
    const sheet = document.createElement("canvas");
    const sw = Math.round(paper.wMm * MM_TO_PX);
    const sh = Math.round(paper.hMm * MM_TO_PX);
    sheet.width = sw;
    sheet.height = sh;
    const ctx = sheet.getContext("2d");
    if (!ctx) return sheet;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, sw, sh);

    if (pageSets.length === 0) return sheet;

    const tempCanvas = document.createElement("canvas");
    const allSingleSided = pageSets.every((s) => !(s.front && s.back));

    // Case 1: All cards on this page are single-sided -> 2-column grid (fits up to 6 cards at full size!)
    if (
      allSingleSided &&
      printLayout === "side-by-side" &&
      sw >= Math.round(CARD_W_MM * MM_TO_PX) * 2 + 60
    ) {
      const cols = 2;
      const rows = Math.ceil(pageSets.length / cols);
      const marginMm = 10;
      const gapMm = 6;
      const availHMm = paper.hMm - marginMm * 2 - gapMm * Math.max(0, rows - 1);
      const scale = Math.min(1, availHMm / (rows * CARD_H_MM));
      const cw = Math.round(CARD_W_MM * scale * MM_TO_PX);
      const ch = Math.round(CARD_H_MM * scale * MM_TO_PX);
      const gapX = Math.round(gapMm * MM_TO_PX);
      const gapY = Math.round(gapMm * MM_TO_PX);
      const topMargin = Math.round(marginMm * MM_TO_PX);
      const startX = Math.round((sw - (cw * cols + gapX * (cols - 1))) / 2);

      for (let i = 0; i < pageSets.length; i++) {
        const side = pageSets[i].front ?? pageSets[i].back;
        if (!side) continue;
        const r = Math.floor(i / cols);
        const col = i % cols;
        const x = startX + col * (cw + gapX);
        const y = topMargin + r * (ch + gapY);
        if (y + ch > sh - 10) break;
        await renderProcessedSideToCanvas(side, tempCanvas);
        ctx.drawImage(tempCanvas, x, y, cw, ch);
      }
      return sheet;
    }

    // Case 2: Front + Back side-by-side rows (max 6 sets per page, auto-scales neatly when 5-6 sets)
    if (
      printLayout === "side-by-side" &&
      sw >= Math.round(CARD_W_MM * MM_TO_PX) * 2 + 40
    ) {
      const totalRows = pageSets.length;
      const marginMm = totalRows >= 5 ? 8 : 12;
      const gapYMm = totalRows >= 5 ? 4.5 : 7;
      const gapXMm = 7;
      const availHMm =
        paper.hMm - marginMm * 2 - gapYMm * Math.max(0, totalRows - 1);
      const scale = Math.min(1, availHMm / (totalRows * CARD_H_MM));

      const cw = Math.round(CARD_W_MM * scale * MM_TO_PX);
      const ch = Math.round(CARD_H_MM * scale * MM_TO_PX);
      const gapX = Math.round(gapXMm * MM_TO_PX);
      const gapY = Math.round(gapYMm * MM_TO_PX);
      const topMargin = Math.round(marginMm * MM_TO_PX);
      const startX = Math.round((sw - (cw * 2 + gapX)) / 2);

      let cursorY = topMargin;
      for (let i = 0; i < pageSets.length; i++) {
        const s = pageSets[i];
        if (cursorY + ch > sh - 10) break;
        if (s.front) {
          await renderProcessedSideToCanvas(s.front, tempCanvas);
          ctx.drawImage(tempCanvas, startX, cursorY, cw, ch);
        }
        if (s.back) {
          await renderProcessedSideToCanvas(s.back, tempCanvas);
          ctx.drawImage(tempCanvas, startX + cw + gapX, cursorY, cw, ch);
        }
        cursorY += ch + gapY;
      }
      return sheet;
    }

    // Case 3: Stacked single-column layout (auto-scales to fit all cards on this page)
    const allSides: SideConfig[] = [];
    for (const s of pageSets) {
      if (s.front) allSides.push(s.front);
      if (s.back) allSides.push(s.back);
    }
    const marginMm = 10;
    const gapYMm = 5;
    const availHMm =
      paper.hMm - marginMm * 2 - gapYMm * Math.max(0, allSides.length - 1);
    const scale = Math.min(1, availHMm / (allSides.length * CARD_H_MM));
    const cw = Math.round(CARD_W_MM * scale * MM_TO_PX);
    const ch = Math.round(CARD_H_MM * scale * MM_TO_PX);
    const gapY = Math.round(gapYMm * MM_TO_PX);
    let cursorY = Math.round(marginMm * MM_TO_PX);
    const startX = Math.round((sw - cw) / 2);

    for (const side of allSides) {
      if (cursorY + ch > sh - 10) break;
      await renderProcessedSideToCanvas(side, tempCanvas);
      ctx.drawImage(tempCanvas, startX, cursorY, cw, ch);
      cursorY += ch + gapY;
    }

    return sheet;
  };

  const buildPrintSheetPages = async (): Promise<HTMLCanvasElement[]> => {
    const nonEmptySets = sets.filter((s) => s.front || s.back);
    if (nonEmptySets.length === 0) {
      return [await renderSingleSheetCanvas([])];
    }

    const safeCopies = Math.max(1, copiesPerPage);
    const expandedSets: NidSet[] = [];
    for (const s of nonEmptySets) {
      for (let c = 0; c < safeCopies; c++) {
        expandedSets.push(s);
      }
    }

    const pages: HTMLCanvasElement[] = [];
    for (let i = 0; i < expandedSets.length; i += MAX_NIDS_PER_PAGE) {
      const chunk = expandedSets.slice(i, i + MAX_NIDS_PER_PAGE);
      pages.push(await renderSingleSheetCanvas(chunk));
    }
    return pages;
  };

  const downloadCardsPng = async () => {
    const nonEmptyCount = sets.filter((s) => s.front || s.back).length;
    if (nonEmptyCount === 0) return;

    // When multiple copies or multiple NID sets exist, export each A4 sheet PNG (max 6 per page)
    if (copiesPerPage > 1 || nonEmptyCount > 1) {
      const sheets = await buildPrintSheetPages();
      sheets.forEach((sheet, idx) => {
        const link = document.createElement("a");
        link.download =
          sheets.length > 1
            ? `nid-sheet-${paper.id}-page-${idx + 1}-of-${sheets.length}.png`
            : `nid-sheet-${paper.id}-${totalNidsToPrint}-cards.png`;
        link.href = sheet.toDataURL("image/png");
        link.click();
      });
      return;
    }

    const cw = Math.round(CARD_W_MM * MM_TO_PX);
    const ch = Math.round(CARD_H_MM * MM_TO_PX);
    const gap = 24;
    const hasFront = Boolean(activeSet?.front);
    const hasBack = Boolean(activeSet?.back);
    if (!hasFront && !hasBack) return;

    const out = document.createElement("canvas");
    const count = (hasFront ? 1 : 0) + (hasBack ? 1 : 0);

    if (printLayout === "side-by-side") {
      out.width = cw * count + (count > 1 ? gap : 0);
      out.height = ch;
    } else {
      out.width = cw;
      out.height = ch * count + (count > 1 ? gap : 0);
    }

    const ctx = out.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);

    const temp = document.createElement("canvas");
    let offset = 0;
    if (activeSet?.front) {
      await renderProcessedSideToCanvas(activeSet.front, temp);
      ctx.drawImage(temp, 0, 0, cw, ch);
      offset = printLayout === "side-by-side" ? cw + gap : ch + gap;
    }
    if (activeSet?.back) {
      await renderProcessedSideToCanvas(activeSet.back, temp);
      if (printLayout === "side-by-side") {
        ctx.drawImage(temp, offset, 0, cw, ch);
      } else {
        ctx.drawImage(temp, 0, offset, cw, ch);
      }
    }

    const link = document.createElement("a");
    link.download = `nid-card-${activeSet?.id ?? "export"}.png`;
    link.href = out.toDataURL("image/png");
    link.click();
  };

  const downloadSheetPdf = async () => {
    const sheets = await buildPrintSheetPages();
    const pdfDoc = await PDFDocument.create();
    const ptW = paper.wMm * 2.83465;
    const ptH = paper.hMm * 2.83465;

    for (const sheet of sheets) {
      const jpgUrl = sheet.toDataURL("image/jpeg", 0.95);
      const jpgBytes = await fetch(jpgUrl).then((r) => r.arrayBuffer());
      const page = pdfDoc.addPage([ptW, ptH]);
      const embedded = await pdfDoc.embedJpg(jpgBytes);
      page.drawImage(embedded, { x: 0, y: 0, width: ptW, height: ptH });
    }

    const bytes = await pdfDoc.save();
    const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nid-print-${paper.id}-${totalNidsToPrint}cards-${sheets.length}pages.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDirectPrint = async () => {
    const sheets = await buildPrintSheetPages();
    setPrintPreviewUrls(sheets.map((s) => s.toDataURL("image/png")));
    setTimeout(() => {
      window.print();
    }, 180);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-3 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:p-5 print:bg-white print:p-0">
      {/* Top Green Header Bar */}
      <div className="no-print mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-emerald-700 via-emerald-600 to-emerald-500 px-4 py-3 shadow-md">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/20 text-white transition hover:bg-black/35"
            title="Back to All Tools"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-700 shadow">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold leading-tight text-white sm:text-lg">
              NID Print Ready
            </h1>
            <p className="text-xs text-emerald-100">
              Old &amp; Smart NID Print Ready
            </p>
          </div>
        </div>

        {/* Center Quick Tools */}
        <div className="flex items-center gap-1.5 rounded-xl bg-black/25 p-1.5 backdrop-blur">
          <button
            onClick={resetSelectedSides}
            className="rounded-lg p-2 text-emerald-100 transition hover:bg-white/15 hover:text-white"
            title="Undo / Reset"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            disabled
            className="rounded-lg p-2 text-emerald-200/40"
            title="Redo"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            onClick={() =>
              updateTargetSides((s) => ({
                ...s,
                rotation: (s.rotation + 90) % 360,
              }))
            }
            className="rounded-lg bg-slate-900/70 p-2 text-white transition hover:bg-slate-900"
            title="Rotate 90°"
          >
            <RotateCw className="h-4 w-4" />
          </button>
          <button
            className="rounded-lg bg-slate-900/70 p-2 text-white"
            title="Pan / View Mode"
          >
            <Hand className="h-4 w-4" />
          </button>
        </div>

        {/* Right Export Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={runNidOcrExtract}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-amber-400 px-3 text-xs font-extrabold text-slate-950 shadow transition hover:bg-amber-300"
            title="NID ছবি থেকে সব তথ্য টেক্সট (Soft Copy) করুন"
          >
            <ScanText className="h-4 w-4" />
            <span className="hidden sm:inline">NID ডাটা টেক্সট (OCR)</span>
          </button>
          <button
            onClick={openA4SheetPreview}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-slate-900/80 px-3 text-xs font-bold text-white shadow transition hover:bg-slate-900"
            title="A4 পেজ প্রিভিউ দেখুন"
          >
            <Eye className="h-4 w-4" />
            <span className="hidden sm:inline">A4 প্রিভিউ</span>
          </button>
          <button
            onClick={handleDirectPrint}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white shadow transition hover:bg-indigo-600"
            title="Print Directly"
          >
            <Printer className="h-4 w-4" />
          </button>
          <button
            onClick={downloadCardsPng}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900/80 text-white shadow transition hover:bg-slate-900"
            title="Download NID Card PNG"
          >
            <Download className="h-4 w-4" />
          </button>
          <button
            onClick={downloadSheetPdf}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-bold text-white shadow transition hover:bg-emerald-800"
            title="Download A4 Print PDF"
          >
            <FileText className="h-4 w-4" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* Main 3-Column Studio Workspace */}
      <div className="no-print mx-auto mt-4 grid max-w-[1440px] gap-4 lg:grid-cols-12">
        {/* Left Sidebar: NID কার্ডসমূহ */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                NID কার্ডসমূহ ({sets.length})
              </h2>
              <button
                onClick={clearAllSets}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400"
              >
                <Trash2 className="h-3 w-3" />
                সব মুছুন
              </button>
            </div>

            <div className="space-y-3">
              {sets.map((s, idx) => (
                <div
                  key={s.id}
                  onClick={() => setActiveSetIdx(idx)}
                  className={`cursor-pointer rounded-xl border p-2.5 transition ${idx === activeSetIdx
                      ? "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-500/10"
                      : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700"
                    }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-1">
                    <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                      সেট {idx + 1} - ফ্রন্ট/ব্যাক
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateSet(idx);
                        }}
                        title="এই সেট কপি করুন"
                        className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 shadow-xs ring-1 ring-slate-200 hover:bg-emerald-50 dark:bg-slate-800 dark:text-emerald-300 dark:ring-slate-700"
                      >
                        <Copy className="h-3 w-3" /> কপি
                      </button>
                      {sets.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeSet(idx);
                          }}
                          title="এই সেট মুছুন"
                          className="rounded bg-rose-50 p-0.5 text-rose-600 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-400"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex h-14 items-center justify-center overflow-hidden rounded border border-slate-200 bg-white text-[10px] text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-500">
                      {s.front ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={s.front.croppedUrl}
                          alt="Front thumb"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        "ফ্রন্ট খালি"
                      )}
                    </div>
                    <div className="flex h-14 items-center justify-center overflow-hidden rounded border border-slate-200 bg-white text-[10px] text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-500">
                      {s.back ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={s.back.croppedUrl}
                          alt="Back thumb"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        "ব্যাক খালি"
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 space-y-2">
            <button
              type="button"
              disabled={pdfLoading}
              onClick={() => pdfInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 py-2.5 text-xs font-extrabold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              <FileUp className="h-4 w-4" />
              {pdfLoading
                ? "PDF থেকে NID সাইজ হচ্ছে..."
                : "NID PDF আপলোড (অটো ফ্রন্ট+ব্যাক)"}
            </button>
            <button
              onClick={() => addSetInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 py-3 text-sm font-bold text-white shadow-md transition hover:from-emerald-500 hover:to-emerald-400"
            >
              <Plus className="h-4 w-4" />
              একাধিক NID যোগ করুন (ছবি/PDF)
            </button>
          </div>
          <input
            ref={pdfInputRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            onChange={handlePdfUpload}
            className="hidden"
          />
          <input
            ref={addSetInputRef}
            type="file"
            accept="image/*,application/pdf,.pdf"
            multiple
            onChange={handleAddNewSet}
            className="hidden"
          />
        </aside>

        {/* Center Canvas Workspace */}
        <section className="flex flex-col items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          {/* Prominent Multiple NID Auto-Paginated Print Bar */}
          <div className="mb-4 w-full rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
                মাল্টিপল NID প্রিন্ট (প্রতি পেজে সর্বোচ্চ ৬টি):
              </span>
              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                মোট {totalNidsToPrint}টি NID → {totalPagesToPrint} পেজ
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {[1, 2, 3, 4, 6, 12, 20].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCopiesPerPage(n)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${copiesPerPage === n
                        ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                        : "border-emerald-200 bg-white text-slate-700 hover:bg-emerald-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      }`}
                  >
                    {n}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={copiesPerPage}
                  onChange={(e) =>
                    setCopiesPerPage(
                      Math.max(1, Math.min(60, Number(e.target.value) || 1))
                    )
                  }
                  title="কাস্টম কপি সংখ্যা (যেমন ২০)"
                  className="w-14 rounded-lg border border-emerald-300 bg-white px-2 py-1.5 text-center text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={runNidOcrExtract}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600"
                >
                  <ScanText className="h-3.5 w-3.5" /> NID টেক্সট (OCR)
                </button>
                <button
                  type="button"
                  onClick={openA4SheetPreview}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  <Eye className="h-3.5 w-3.5" /> A4 প্রিভিউ ও প্রিন্ট
                </button>
              </div>
            </div>
          </div>

          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
            <div className="mb-3 flex items-center justify-between">
              <span className="rounded-lg bg-slate-200 px-2.5 py-1 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                সেট {activeSetIdx + 1}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Standard 85.6 × 54 mm
              </span>
            </div>

            <div
              style={{
                transform: `scale(${zoom / 100})`,
                transformOrigin: "top center",
              }}
              className="space-y-4 transition-transform"
            >
              {/* Front Side */}
              {activeSet?.front ? (
                <div className="group relative">
                  <SideCanvasPreview
                    side={activeSet.front}
                    label="NID Front"
                  />
                  <button
                    onClick={() => frontInputRef.current?.click()}
                    className="absolute right-2 top-2 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 transition group-hover:opacity-100"
                  >
                    Change Front
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => frontInputRef.current?.click()}
                  className="flex h-52 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-300 bg-white text-center transition hover:border-emerald-500 dark:border-emerald-500/30 dark:bg-slate-900"
                >
                  <ImagePlus className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
                  <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    ফ্রন্ট সাইড খালি
                  </p>
                  <span className="mt-3 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-1.5 text-xs font-bold text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300">
                    + ফ্রন্ট আপলোড করুন
                  </span>
                </div>
              )}

              {/* Back Side */}
              {activeSet?.back ? (
                <div className="group relative">
                  <SideCanvasPreview side={activeSet.back} label="NID Back" />
                  <button
                    onClick={() => backInputRef.current?.click()}
                    className="absolute right-2 top-2 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 transition group-hover:opacity-100"
                  >
                    Change Back
                  </button>
                </div>
              ) : (
                <div className="flex h-52 flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-300 bg-white p-4 text-center dark:border-emerald-500/30 dark:bg-slate-900">
                  <ImagePlus className="h-6 w-6 text-slate-400" />
                  <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    ব্যাক সাইড খালি
                  </p>
                  <div className="mt-3 flex flex-col gap-2">
                    <button
                      onClick={swapFrontBack}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      সুইচ করুন
                    </button>
                    <button
                      onClick={() => backInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300"
                    >
                      + ব্যাক আপলোড করুন
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <input
            ref={frontInputRef}
            type="file"
            accept="image/*,application/pdf,.pdf"
            onChange={(e) => handleUploadSide(e, "front")}
            className="hidden"
          />
          <input
            ref={backInputRef}
            type="file"
            accept="image/*,application/pdf,.pdf"
            onChange={(e) => handleUploadSide(e, "back")}
            className="hidden"
          />

          {/* Bottom Zoom Bar */}
          <div className="mt-5 inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
            <button
              onClick={() => setZoom((z) => Math.max(60, z - 10))}
              className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="w-10 text-center">{zoom}%</span>
            <button
              onClick={() => setZoom((z) => Math.min(140, z + 10))}
              className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Right Inspector Panel */}
        <aside className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          {/* Manual & Auto Crop */}
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">ক্রপ ও অটো-ডিটেক্ট</h3>
              <button
                onClick={runAutoCropSelected}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300"
              >
                <Wand2 className="h-3 w-3" />
                অটো ক্রপ
              </button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                disabled={!activeSet?.front}
                onClick={() =>
                  activeSet?.front &&
                  setCropModal({ side: "front", url: activeSet.front.rawUrl })
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 py-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-40 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300"
              >
                <Crop className="h-3.5 w-3.5" />
                ফ্রন্ট ক্রপ
              </button>
              <button
                disabled={!activeSet?.back}
                onClick={() =>
                  activeSet?.back &&
                  setCropModal({ side: "back", url: activeSet.back.rawUrl })
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300"
              >
                <Crop className="h-3.5 w-3.5" />
                ব্যাক ক্রপ
              </button>
            </div>
          </div>

          {/* Target Side */}
          <div>
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              কোন পাশে বদলাবেন
            </h3>
            <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950">
              {[
                { id: "both", label: "দুই পাশ" },
                { id: "front", label: "ফ্রন্ট" },
                { id: "back", label: "ব্যাক" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTargetSide(t.id as typeof targetSide)}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${targetSide === t.id
                      ? "bg-white text-emerald-700 shadow-xs ring-1 ring-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Adjustments */}
          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                এডজাস্টমেন্ট
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {targetSide === "both"
                  ? "উভয় পাশ"
                  : targetSide === "front"
                    ? "ফ্রন্ট"
                    : "ব্যাক"}
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>Saturation:</span>
                <span className="rounded bg-white px-2 py-0.5 font-mono text-slate-800 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-0">
                  {activeReferenceSide?.saturation ?? 0}
                </span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={activeReferenceSide?.saturation ?? 0}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  updateTargetSides((s) => ({ ...s, saturation: v }));
                }}
                className="mt-1.5 w-full accent-emerald-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>লেভেলস (সাদা/কালো):</span>
                <span className="rounded bg-white px-2 py-0.5 font-mono text-slate-800 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-0">
                  {activeReferenceSide?.levels ?? 0}
                </span>
              </div>
              <input
                type="range"
                min={-100}
                max={100}
                value={activeReferenceSide?.levels ?? 0}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  updateTargetSides((s) => ({ ...s, levels: v }));
                }}
                className="mt-1.5 w-full accent-emerald-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>লিখা গাঢ় করা (Text Deepen):</span>
                <span className="rounded bg-white px-2 py-0.5 font-mono text-slate-800 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-0">
                  {activeReferenceSide?.textDeepen ?? 0}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={activeReferenceSide?.textDeepen ?? 0}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  updateTargetSides((s) => ({ ...s, textDeepen: v }));
                }}
                className="mt-1.5 w-full accent-emerald-600"
              />
            </div>
          </div>

          {/* Print & Page Settings */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              প্রিন্ট পেজ ও লেআউট
            </h3>
            <div>
              <label className="block text-[11px] text-slate-600 dark:text-slate-400">
                পেজ সাইজ (Paper Size)
              </label>
              <select
                value={paperId}
                onChange={(e) =>
                  setPaperId(e.target.value as "a4" | "letter" | "4r")
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {PAPER_SIZES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-600 dark:text-slate-400">
                এক পেজে কয় কপি প্রিন্ট করবেন?
              </label>
              <div className="mt-1 grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCopiesPerPage(n)}
                    className={`rounded-lg border py-1.5 text-xs font-bold transition ${copiesPerPage === n
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      }`}
                  >
                    {n}টি
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                মোট প্রিন্ট হবে: {totalNidsToPrint}টি NID ({totalPagesToPrint} পেজ, প্রতি পেজে সর্বোচ্চ ৬টি)
              </p>
            </div>
            <div>
              <label className="block text-[11px] text-slate-600 dark:text-slate-400">
                কার্ড সাজানোর ধরন
              </label>
              <div className="mt-1 grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => setPrintLayout("side-by-side")}
                  className={`rounded-lg border py-1.5 text-xs font-semibold ${printLayout === "side-by-side"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
                    }`}
                >
                  পাশাপাশি
                </button>
                <button
                  onClick={() => setPrintLayout("stacked")}
                  className={`rounded-lg border py-1.5 text-xs font-semibold ${printLayout === "stacked"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
                    }`}
                >
                  উপরে-নিচে
                </button>
              </div>
            </div>
          </div>

          {/* Clean & Upscale Actions */}
          <div className="space-y-2.5">
            <button
              onClick={() =>
                updateTargetSides((s) => ({ ...s, cleaned: !s.cleaned }))
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 py-3 text-sm font-bold text-white shadow transition hover:from-emerald-500 hover:to-emerald-400"
            >
              <Sparkles className="h-4 w-4" />
              ক্লিন করুন
            </button>

            <p className="text-center text-[11px] font-medium text-amber-600 dark:text-amber-400">
              সব কালার কারেকশন শেষে আপস্কেল করুন
            </p>

            <button
              onClick={() =>
                updateTargetSides((s) => ({ ...s, upscaled: !s.upscaled }))
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-700 to-emerald-600 py-3 text-sm font-bold text-white shadow transition hover:from-emerald-600 hover:to-emerald-500"
            >
              <Maximize2 className="h-4 w-4" />
              আপস্কেল
            </button>

            <button
              onClick={resetSelectedSides}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              নির্বাচিত পাশের সব রিসেট
            </button>
          </div>
        </aside>
      </div>

      {/* Printable Sheets (only visible during window.print()) */}
      {printPreviewUrls.length > 0 && (
        <div className="hidden print:block">
          {printPreviewUrls.map((url, idx) => (
            <div
              key={idx}
              style={{
                pageBreakAfter:
                  idx < printPreviewUrls.length - 1 ? "always" : "auto",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Print Sheet Page ${idx + 1}`}
                className="h-auto w-full object-contain"
              />
            </div>
          ))}
        </div>
      )}

      {/* NID Soft Copy (OCR) Modal */}
      {ocrOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => !ocrLoading && setOcrOpen(false)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                  <ScanText className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold">
                    NID ডাটা Soft Copy (বাংলা + English OCR)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    যেকোনো ফিল্ড এডিট, ১-ক্লিক কপি, TXT ডাউনলোড বা Job Autofill-এ পাঠাতে পারবেন
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={ocrLoading}
                onClick={() => setOcrOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {ocrLoading ? (
              <div className="py-12 text-center">
                <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                  {ocrProgress.status}
                </p>
                <div className="mx-auto mt-4 h-2.5 w-full max-w-md overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                    style={{ width: `${ocrProgress.pct}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {ocrProgress.pct}% — প্রথমবার বাংলা ভাষা ডাটা লোড হতে কয়েক সেকেন্ড সময় লাগতে পারে
                </p>
              </div>
            ) : ocrData ? (
              <div className="flex-1 space-y-4 overflow-y-auto pr-1">
                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      { key: "nameBn", label: "নাম (বাংলা)" },
                      { key: "nameEn", label: "Name (English)" },
                      { key: "father", label: "পিতা (Father's Name)" },
                      { key: "mother", label: "মাতা (Mother's Name)" },
                      { key: "dob", label: "Date of Birth" },
                      { key: "nidNo", label: "NID Number" },
                    ] as const
                  ).map((f) => (
                    <div key={f.key}>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        {f.label}
                      </label>
                      <div className="mt-1 flex gap-1.5">
                        <input
                          value={ocrData[f.key]}
                          onChange={(e) =>
                            setOcrData((prev) =>
                              prev ? { ...prev, [f.key]: e.target.value } : prev
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />
                        <button
                          type="button"
                          onClick={() => copyOcrField(f.key, ocrData[f.key])}
                          className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          title="Copy"
                        >
                          {ocrCopiedKey === f.key ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    ঠিকানা (Address — ব্যাক সাইড থেকে)
                  </label>
                  <div className="mt-1 flex gap-1.5">
                    <textarea
                      rows={2}
                      value={ocrData.address}
                      onChange={(e) =>
                        setOcrData((prev) =>
                          prev ? { ...prev, address: e.target.value } : prev
                        )
                      }
                      placeholder="ব্যাক সাইড আপলোড করলে ঠিকানা অটো আসবে..."
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => copyOcrField("address", ocrData.address)}
                      className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {ocrCopiedKey === "address" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <details className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
                  <summary className="cursor-pointer font-bold text-slate-600 dark:text-slate-300">
                    সম্পূর্ণ Raw OCR টেক্সট দেখুন
                  </summary>
                  <pre className="mt-2 max-h-36 overflow-auto whitespace-pre-wrap font-mono text-[11px] text-slate-700 dark:text-slate-300">
                    {ocrData.rawText || "কোনো টেক্সট পাওয়া যায়নি"}
                  </pre>
                </details>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => copyOcrField("ALL", formatAllOcrText(ocrData))}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    {ocrCopiedKey === "ALL" ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> সব কপি হয়েছে!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> সব টেক্সট কপি
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={downloadOcrTxt}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Download className="h-3.5 w-3.5" /> TXT ডাউনলোড
                  </button>
                  <button
                    type="button"
                    onClick={sendOcrToJobAutofill}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {ocrSentToAutofill
                      ? "Job Autofill-এ সেভ হয়েছে ✓"
                      : "Job Autofill-এ পাঠান"}
                  </button>
                  {ocrSentToAutofill && (
                    <Link
                      href="/tools/job-autofill"
                      className="text-xs font-bold text-indigo-600 underline dark:text-indigo-400"
                    >
                      Autofill খুলুন →
                    </Link>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* A4 Multi-Page Sheet Live Preview Modal */}
      {sheetModalUrls.length > 0 && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setSheetModalUrls([])}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  {paper.label} — প্রিন্ট প্রিভিউ ({totalNidsToPrint}টি NID • মোট {sheetModalUrls.length} পেজ)
                </h3>
                <p className="text-[11px] text-slate-400">
                  প্রতি পেজে সর্বোচ্চ ৬টি করে স্বয়ংক্রিয়ভাবে ভাগ করা হয়েছে
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSheetModalUrls([]);
                    void handleDirectPrint();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500"
                >
                  <Printer className="h-3.5 w-3.5" /> সব প্রিন্ট
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSheetModalUrls([]);
                    void downloadCardsPng();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-600"
                >
                  <Download className="h-3.5 w-3.5" /> PNG ({sheetModalUrls.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSheetModalUrls([]);
                    void downloadSheetPdf();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <FileText className="h-3.5 w-3.5" /> PDF ({sheetModalUrls.length} পেজ)
                </button>
                <button
                  type="button"
                  onClick={() => setSheetModalUrls([])}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 space-y-5 overflow-auto rounded-xl bg-slate-950 p-4">
              {sheetModalUrls.map((url, idx) => {
                const startCard = idx * MAX_NIDS_PER_PAGE + 1;
                const endCard = Math.min(
                  (idx + 1) * MAX_NIDS_PER_PAGE,
                  totalNidsToPrint
                );
                const countOnPage = Math.max(0, endCard - startCard + 1);
                return (
                  <div key={idx} className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                      <span>
                        পেজ {idx + 1} / {sheetModalUrls.length} ({countOnPage}টি NID)
                      </span>
                      <a
                        href={url}
                        download={`nid-page-${idx + 1}.png`}
                        className="rounded bg-slate-800 px-2.5 py-1 text-[11px] text-emerald-400 hover:bg-slate-700"
                      >
                        এই পেজ PNG ডাউনলোড
                      </a>
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`A4 NID Print Sheet Page ${idx + 1}`}
                      className="mx-auto max-h-[68vh] w-auto rounded bg-white shadow-lg"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Crop Modal */}
      {cropModal && (
        <NidCropModal
          imageUrl={cropModal.url}
          title={
            cropModal.side === "front"
              ? "ফ্রন্ট সাইড ম্যানুয়াল ক্রপ"
              : "ব্যাক সাইড ম্যানুয়াল ক্রপ"
          }
          onClose={() => setCropModal(null)}
          onSave={(croppedUrl) => {
            const side = cropModal.side;
            setSets((prev) =>
              prev.map((s, idx) =>
                idx === activeSetIdx && s[side]
                  ? { ...s, [side]: { ...s[side]!, croppedUrl } }
                  : s
              )
            );
            setCropModal(null);
          }}
        />
      )}
    </div>
  );
}
