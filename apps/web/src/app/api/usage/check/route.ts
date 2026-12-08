import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const FREE_DAILY_LIMIT = 5;
const GUEST_COOKIE = "itsebabd_guest_usage";

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export async function GET() {
  const me = await getCurrentUser();
  const today = todayKey();

  if (me) {
    const user = await prisma.user.findUnique({
      where: { id: me.id },
      select: { plan: true, dailyUsage: true, lastUsageDay: true },
    });
    if (user?.plan === "PRO") {
      return NextResponse.json({
        plan: "PRO",
        usedToday: 0,
        limit: null,
        remaining: null,
      });
    }
    const used = user?.lastUsageDay === today ? user.dailyUsage : 0;
    return NextResponse.json({
      plan: "FREE",
      usedToday: used,
      limit: FREE_DAILY_LIMIT,
      remaining: Math.max(0, FREE_DAILY_LIMIT - used),
    });
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get(GUEST_COOKIE)?.value;
  let used = 0;
  if (raw) {
    const [day, countStr] = raw.split(":");
    if (day === today) used = Number(countStr) || 0;
  }

  return NextResponse.json({
    plan: "GUEST",
    usedToday: used,
    limit: FREE_DAILY_LIMIT,
    remaining: Math.max(0, FREE_DAILY_LIMIT - used),
  });
}

export async function POST() {
  const me = await getCurrentUser();
  const today = todayKey();

  if (me) {
    const user = await prisma.user.findUnique({
      where: { id: me.id },
      select: { id: true, plan: true, dailyUsage: true, lastUsageDay: true },
    });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    if (user.plan === "PRO") {
      return NextResponse.json({ allowed: true, plan: "PRO" });
    }

    const currentUsed = user.lastUsageDay === today ? user.dailyUsage : 0;
    if (currentUsed >= FREE_DAILY_LIMIT) {
      return NextResponse.json(
        {
          allowed: false,
          error: `আজকের ফ্রি লিমিট (${FREE_DAILY_LIMIT}টি) শেষ! আনলিমিটেড ব্যবহারের জন্য PRO প্যাকেজ নিন।`,
        },
        { status: 403 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { dailyUsage: currentUsed + 1, lastUsageDay: today },
    });
    return NextResponse.json({
      allowed: true,
      plan: "FREE",
      remaining: FREE_DAILY_LIMIT - (currentUsed + 1),
    });
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get(GUEST_COOKIE)?.value;
  let used = 0;
  if (raw) {
    const [day, countStr] = raw.split(":");
    if (day === today) used = Number(countStr) || 0;
  }

  if (used >= FREE_DAILY_LIMIT) {
    return NextResponse.json(
      {
        allowed: false,
        error: `আজকের ফ্রি লিমিট (${FREE_DAILY_LIMIT}টি) শেষ! আনলিমিটেড ব্যবহারের জন্য PRO প্যাকেজ নিন।`,
      },
      { status: 403 }
    );
  }

  const res = NextResponse.json({
    allowed: true,
    plan: "GUEST",
    remaining: FREE_DAILY_LIMIT - (used + 1),
  });
  res.cookies.set(GUEST_COOKIE, `${today}:${used + 1}`, {
    httpOnly: true,
    path: "/",
    maxAge: 60 * 60 * 24,
  });
  return res;
}
