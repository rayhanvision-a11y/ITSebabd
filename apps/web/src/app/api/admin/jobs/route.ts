import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const jobs = await prisma.jobCircular.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ jobs });
}

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me || me.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const org = (body?.org as string | undefined)?.trim();
  const post = (body?.post as string | undefined)?.trim();
  const deadline = (body?.deadline as string | undefined)?.trim();
  const url = (body?.url as string | undefined)?.trim();
  const vacancies = (body?.vacancies as string | undefined)?.trim() || "উল্লেখ নেই";
  const category = (body?.category as string | undefined)?.trim() || "সরকারি";
  const startDate = (body?.startDate as string | undefined)?.trim() || null;
  const endDate = (body?.endDate as string | undefined)?.trim() || null;
  const noticeUrl = (body?.noticeUrl as string | undefined)?.trim() || null;

  if (!org || !post || !deadline || !url) {
    return NextResponse.json(
      { error: "All job fields are required" },
      { status: 400 }
    );
  }

  const job = await prisma.jobCircular.create({
    data: {
      org,
      post,
      vacancies,
      category,
      startDate,
      endDate,
      deadline,
      url,
      noticeUrl,
    },
  });
  return NextResponse.json({ job }, { status: 201 });
}

export async function DELETE(req: Request) {
  const me = await getCurrentUser();
  if (!me || me.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }

  await prisma.jobCircular.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
