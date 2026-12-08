import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const me = await getCurrentUser();
  if (!me || me.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const payments = await prisma.paymentRequest.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ payments });
}

export async function PATCH(req: Request) {
  const me = await getCurrentUser();
  if (!me || me.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const paymentId = body?.paymentId as string | undefined;
  const action = body?.action as "APPROVE" | "REJECT" | undefined;

  if (!paymentId || !action) {
    return NextResponse.json(
      { error: "paymentId and action required" },
      { status: 400 }
    );
  }

  const payment = await prisma.paymentRequest.findUnique({
    where: { id: paymentId },
  });
  if (!payment) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }

  const nextStatus = action === "APPROVE" ? "APPROVED" : "REJECTED";
  const updated = await prisma.paymentRequest.update({
    where: { id: paymentId },
    data: { status: nextStatus },
  });

  if (action === "APPROVE" && payment.userEmail) {
    const targetUser = await prisma.user.findUnique({
      where: { email: payment.userEmail },
    });
    if (targetUser) {
      await prisma.user.update({
        where: { id: targetUser.id },
        data: {
          plan: "PRO",
          credits: { increment: 50 },
        },
      });
      await prisma.creditTransaction.create({
        data: {
          userId: targetUser.id,
          amount: 50,
          reason: `PRO Plan Approved (${payment.planName})`,
        },
      });
    }
  }

  return NextResponse.json({ payment: updated });
}
