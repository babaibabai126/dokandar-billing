import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guard } from "@/lib/auth";
import { ensureSeed } from "@/lib/setup";

export async function GET(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  await ensureSeed();
  const products = await prisma.product.findMany({
    where: { active: true },
    orderBy: { nameBn: "asc" },
  });
  return NextResponse.json({ ok: true, items: products });
}

export async function POST(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const b = await req.json();
    const nameBn = String(b?.nameBn ?? "").trim();
    const nameEn = String(b?.nameEn ?? "").trim();
    if (!nameBn && !nameEn) {
      return NextResponse.json({ ok: false, error: "name_required" }, { status: 400 });
    }
    const price = Number(b?.price ?? 0);
    const stock = Number(b?.stock ?? 0);
    if (!isFinite(price) || price < 0 || !isFinite(stock) || stock < 0) {
      return NextResponse.json({ ok: false, error: "bad_number" }, { status: 400 });
    }
    const product = await prisma.product.create({
      data: {
        nameBn: nameBn || nameEn,
        nameEn,
        image: String(b?.image ?? ""),
        unit: String(b?.unit ?? "pcs"),
        price,
        gstRate: Number(b?.gstRate ?? 0) || 0,
        stock,
        stockAlert: Number(b?.stockAlert ?? 5) || 0,
      },
    });
    return NextResponse.json({ ok: true, item: product });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
