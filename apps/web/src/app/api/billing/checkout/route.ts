import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const ALLOWED_PLANS: Record<string, { amountBdt: number; label: string }> = {
  "plan-1m": { amountBdt: 99, label: "প্রাথমিক (১ মাস)" },
  "plan-3m": { amountBdt: 200, label: "জনপ্রিয় (৩ মাস)" },
  "plan-6m": { amountBdt: 300, label: "প্রচেষ্টা (৬ মাস)" },
  "plan-12m": { amountBdt: 500, label: "উদ্যম (১২ মাস)" },
};

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const planId = body?.planId as string | undefined;
  const paymentMethod = (body?.paymentMethod as string | undefined) ?? "BANGLA_QR";
  const senderNumber = (body?.senderNumber as string | undefined)?.trim();
  const trxId = (body?.trxId as string | undefined)?.trim();

  if (!planId || !ALLOWED_PLANS[planId]) {
    return NextResponse.json(
      { error: "সঠিক প্যাকেজ নির্বাচন করুন" },
      { status: 400 }
    );
  }

  if (!senderNumber && !trxId) {
    return NextResponse.json(
      { error: "অনুগ্রহ করে প্রেরক নম্বর অথবা ট্রানজেকশন আইডি (TrxID) দিন" },
      { status: 400 }
    );
  }

  const plan = ALLOWED_PLANS[planId];
  const me = await getCurrentUser();

  const record = await prisma.paymentRequest.create({
    data: {
      userEmail: me?.email ?? null,
      planId,
      planName: plan.label,
      amountBdt: plan.amountBdt,
      paymentMethod,
      senderNumber: senderNumber || null,
      trxId: trxId || null,
    },
  });

  return NextResponse.json({
    ok: true,
    id: record.id,
    message: `ধন্যবাদ! আপনার ${plan.label} (৳${plan.amountBdt}) পেমেন্ট রিকোয়েস্ট সফলভাবে জমা হয়েছে। যাচাই শেষে আপনার অ্যাকাউন্ট অ্যাক্টিভ করা হবে।`,
  });
}
