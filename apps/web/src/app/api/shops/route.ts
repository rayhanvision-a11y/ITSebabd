import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 12,
    select: {
      id: true,
      name: true,
      shopCode: true,
      plan: true,
      role: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ shops: users });
}
