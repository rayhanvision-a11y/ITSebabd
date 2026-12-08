import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const me = await getCurrentUser();
  if (!me || me.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      credits: true,
      plan: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ users });
}

export async function PATCH(req: Request) {
  const me = await getCurrentUser();
  if (!me || me.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const userId = body?.userId as string | undefined;
  const creditDelta = body?.creditDelta as number | undefined;
  const plan = body?.plan as string | undefined;
  const role = body?.role as string | undefined;

  if (!userId) {
    return NextResponse.json({ error: "userId required" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const nextCredits =
    typeof creditDelta === "number"
      ? Math.max(0, target.credits + creditDelta)
      : target.credits;

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      credits: nextCredits,
      plan: plan === "PRO" || plan === "FREE" ? plan : target.plan,
      role: role === "ADMIN" || role === "USER" ? role : target.role,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      credits: true,
      plan: true,
      createdAt: true,
    },
  });

  if (typeof creditDelta === "number" && creditDelta !== 0) {
    await prisma.creditTransaction.create({
      data: {
        userId,
        amount: creditDelta,
        reason: `Admin adjustment by ${me.email}`,
      },
    });
  }

  return NextResponse.json({ user: updated });
}
