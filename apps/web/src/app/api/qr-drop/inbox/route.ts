import { NextResponse } from "next/server";
import { unlink } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const me = await getCurrentUser();
  if (!me) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let user = await prisma.user.findUnique({
    where: { id: me.id },
    select: { id: true, name: true, shopCode: true },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (!user.shopCode) {
    const generatedCode = `SHOP-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    user = await prisma.user.update({
      where: { id: user.id },
      data: { shopCode: generatedCode },
      select: { id: true, name: true, shopCode: true },
    });
  }

  const drops = await prisma.printDrop.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    shopName: user.name,
    shopCode: user.shopCode,
    drops,
  });
}

export async function PATCH(req: Request) {
  const me = await getCurrentUser();
  if (!me) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const id = body?.id as string | undefined;
  if (!id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }

  const updated = await prisma.printDrop.updateMany({
    where: { id, userId: me.id },
    data: { printed: true },
  });

  return NextResponse.json({ ok: updated.count > 0 });
}

export async function DELETE(req: Request) {
  const me = await getCurrentUser();
  if (!me) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }

  const target = await prisma.printDrop.findFirst({
    where: { id, userId: me.id },
  });
  if (!target) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.printDrop.delete({ where: { id: target.id } });

  try {
    const fullPath = path.join(process.cwd(), "public", target.fileUrl);
    await unlink(fullPath);
  } catch {
    // Ignore if file already removed
  }

  return NextResponse.json({ ok: true });
}
