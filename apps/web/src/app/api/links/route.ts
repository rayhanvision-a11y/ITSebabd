import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const links = await prisma.importantLink.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ links });
}

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me || me.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const title = (body?.title as string | undefined)?.trim();
  const desc = (body?.desc as string | undefined)?.trim() ?? "";
  const cat = (body?.cat as string | undefined)?.trim() ?? "অন্যান্য";
  const url = (body?.url as string | undefined)?.trim();

  if (!title || !url) {
    return NextResponse.json(
      { error: "Title and URL required" },
      { status: 400 }
    );
  }

  const link = await prisma.importantLink.upsert({
    where: { url },
    update: { title, desc, cat },
    create: { title, desc, cat, url },
  });
  return NextResponse.json({ link }, { status: 201 });
}

export async function DELETE(req: Request) {
  const me = await getCurrentUser();
  if (!me || me.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  await prisma.importantLink.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
