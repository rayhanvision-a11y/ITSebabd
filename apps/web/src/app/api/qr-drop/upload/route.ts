import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const shopCode = searchParams.get("shopCode")?.trim();
  if (!shopCode) {
    return NextResponse.json({ error: "shopCode required" }, { status: 400 });
  }

  const shop = await prisma.user.findUnique({
    where: { shopCode },
    select: { name: true, shopCode: true },
  });

  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  return NextResponse.json({ shopName: shop.name, shopCode: shop.shopCode });
}

export async function POST(req: Request) {
  const form = await req.formData();
  const shopCode = (form.get("shopCode") as string | null)?.trim();
  const senderName =
    (form.get("senderName") as string | null)?.trim() || "Walk-in Customer";
  const senderPhone = (form.get("senderPhone") as string | null)?.trim() || "";
  const fileType = (form.get("fileType") as string | null) || "DOCUMENT";
  const copies = Math.max(1, Number(form.get("copies") ?? 1));
  const colorMode = (form.get("colorMode") as string | null) || "COLOR";
  const note = (form.get("note") as string | null)?.trim() || "";
  const file = form.get("file") as File | null;

  if (!shopCode || !file) {
    return NextResponse.json(
      { error: "Shop code and file are required" },
      { status: 400 }
    );
  }

  const shop = await prisma.user.findUnique({ where: { shopCode } });
  if (!shop) {
    return NextResponse.json({ error: "Invalid Shop QR Code" }, { status: 404 });
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads", "qr-drops");
  await mkdir(uploadDir, { recursive: true });

  const ext = path.extname(file.name) || ".bin";
  const safeBase = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
  const filePath = path.join(uploadDir, safeBase);
  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, bytes);

  const drop = await prisma.printDrop.create({
    data: {
      userId: shop.id,
      senderName,
      senderPhone: senderPhone || null,
      fileType,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      fileUrl: `/uploads/qr-drops/${safeBase}`,
      copies,
      colorMode,
      note: note || null,
    },
  });

  return NextResponse.json({ ok: true, dropId: drop.id }, { status: 201 });
}
