import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const AI_API = process.env.NEXT_PUBLIC_AI_API_URL ?? "http://localhost:8000";

const DRESS_PROMPTS: Record<string, string> = {
  current: "Keep the person's current clothing unchanged.",
  "solid-shirt":
    "Change the person's clothing to a crisp solid light-colored formal collared button-down shirt.",
  "check-shirt":
    "Change the person's clothing to a neat formal checkered collared button-down shirt.",
  blazer:
    "Change the person's clothing to a crisp dark navy formal blazer over a clean white collared shirt.",
  "tie-suit":
    "Change the person's clothing to a sharp dark charcoal formal suit, white collared shirt, and classic silk tie.",
  panjabi:
    "Change the person's clothing to a neat traditional Bangladeshi formal white/cream Panjabi with subtle collar embroidery.",
  hijab:
    "Dress the person in a neat, modest formal hijab and matching formal attire.",
  saree:
    "Dress the person in an elegant, neat formal traditional Bangladeshi saree.",
};

export async function POST(req: Request) {
  const user = await getCurrentUser();
  let remainingCredits: number | null = null;

  if (user) {
    if (user.credits < 2) {
      return NextResponse.json(
        { error: "পর্যাপ্ত AI কয়েন নেই। অনুগ্রহ করে ক্রেডিট কিনুন।" },
        { status: 402 }
      );
    }
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { credits: { decrement: 2 } },
      select: { credits: true },
    });
    await prisma.creditTransaction.create({
      data: {
        userId: user.id,
        amount: -2,
        reason: "AI Photo Studio generation",
      },
    });
    remainingCredits = updated.credits;
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const bgColor = (formData.get("bg_color") as string | null) ?? "#0ea5e9";
  const dress = (formData.get("dress") as string | null) ?? "current";
  const optionsRaw = (formData.get("options") as string | null) ?? "[]";
  const customPrompt = (formData.get("custom_prompt") as string | null) ?? "";

  if (!file) {
    return NextResponse.json({ error: "Photo file required" }, { status: 400 });
  }

  // 1. If GEMINI_API_KEY is configured, use Gemini Image Generation for full dress + studio edit
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const arrayBuf = await file.arrayBuffer();
      const base64Img = Buffer.from(arrayBuf).toString("base64");
      const mimeType = file.type || "image/png";
      const optsList: string[] = JSON.parse(optionsRaw);

      const prompt = [
        "Edit this passport portrait photo while strictly preserving the person's exact face, facial features, skin tone, and identity.",
        "Center the person upright facing forward in standard 40x50mm passport framing.",
        `Replace the background with a clean solid studio backdrop of hex color ${bgColor}.`,
        DRESS_PROMPTS[dress] ?? DRESS_PROMPTS.current,
        optsList.length > 0 ? `Apply these refinements: ${optsList.join(", ")}.` : "",
        customPrompt ? `Additional instruction: ${customPrompt}` : "",
      ]
        .filter(Boolean)
        .join(" ");

      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  { inlineData: { mimeType, data: base64Img } },
                ],
              },
            ],
            generationConfig: { responseModalities: ["IMAGE"] },
          }),
          signal: AbortSignal.timeout(30000),
        }
      );

      if (geminiRes.ok) {
        const gData = await geminiRes.json();
        const parts = gData?.candidates?.[0]?.content?.parts ?? [];
        const imgPart = parts.find(
          (p: { inlineData?: { data?: string; mimeType?: string } }) =>
            p.inlineData?.data
        );
        if (imgPart?.inlineData?.data) {
          return NextResponse.json({
            mode: "ai-backend",
            imageDataUrl: `data:${imgPart.inlineData.mimeType ?? "image/png"};base64,${imgPart.inlineData.data}`,
            remainingCredits,
          });
        }
      }
    } catch {
      // Fall through to local background removal
    }
  }

  // 2. Try local Python AI backend if running
  try {
    const forward = new FormData();
    forward.append("file", file);
    forward.append("bg_color", bgColor);

    const aiRes = await fetch(`${AI_API}/api/remove-bg`, {
      method: "POST",
      body: forward,
      signal: AbortSignal.timeout(8000),
    });

    if (aiRes.ok) {
      const arrayBuf = await aiRes.arrayBuffer();
      const base64 = Buffer.from(arrayBuf).toString("base64");
      return NextResponse.json({
        mode: "ai-backend",
        imageDataUrl: `data:image/png;base64,${base64}`,
        remainingCredits,
      });
    }
  } catch {
    // AI backend not running locally — fall back to client-side AI background removal
  }

  return NextResponse.json({
    mode: "client-studio",
    dressRequiresApiKey: dress !== "current" && !geminiKey,
    remainingCredits,
  });
}
