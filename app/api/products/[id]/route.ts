import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guard } from "@/lib/auth";

type P = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: P) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const { id } = await params;
    const pid = Number(id);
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
    const product = await prisma.product.update({
      where: { id: pid },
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

/**
 * PATCH — stock-in: add received quantity to existing stock.
 * body: { addStock: number } (positive adds, negative allowed for correction)
 */
export async function PATCH(req: NextRequest, { params }: P) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const { id } = await params;
    const pid = Number(id);
    const b = await req.json();
    const add = Number(b?.addStock);
    if (!isFinite(add)) {
      return NextResponse.json({ ok: false, error: "bad_number" }, { status: 400 });
    }
    const product = await prisma.product.findUnique({ where: { id: pid } });
    if (!product) {
      return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
    }
    const newStock = Math.max(0, Math.round((product.stock + add) * 100) / 100);
    const updated = await prisma.product.update({
      where: { id: pid },
      data: { stock: newStock },
    });
    return NextResponse.json({ ok: true, item: updated });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: P) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const { id } = await params;
    await prisma.product.delete({ where: { id: Number(id) } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
