import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guard } from "@/lib/auth";

type P = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: P) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const { id } = await params;
    const bill = await prisma.bill.findUnique({
      where: { id: Number(id) },
      include: { items: true },
    });
    if (!bill) {
      return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, bill });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}

/** Cancel bill: restore stock and delete */
export async function DELETE(req: NextRequest, { params }: P) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const { id } = await params;
    const billId = Number(id);
    await prisma.$transaction(async (tx) => {
      const bill = await tx.bill.findUnique({ where: { id: billId }, include: { items: true } });
      if (!bill) throw new Error("not_found");
      for (const it of bill.items) {
        if (it.productId) {
          // updateMany never throws if the product row is gone
          await tx.product.updateMany({
            where: { id: it.productId },
            data: { stock: { increment: it.qty } },
          });
        }
      }
      await tx.bill.delete({ where: { id: billId } });
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
