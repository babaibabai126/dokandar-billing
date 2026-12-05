import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guard } from "@/lib/auth";
import { r2 } from "@/lib/utils";

type P = { params: Promise<{ id: string }> };

/**
 * POST /api/bills/[id]/settle  — collect a due payment for a bill
 * body: { amount: number }
 */
export async function POST(req: NextRequest, { params }: P) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const { id } = await params;
    const billId = Number(id);
    const b = await req.json();
    const amount = r2(Number(b?.amount) || 0);
    if (amount <= 0) {
      return NextResponse.json({ ok: false, error: "bad_amount" }, { status: 400 });
    }
    const bill = await prisma.bill.findUnique({ where: { id: billId } });
    if (!bill) {
      return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
    }
    if (bill.dueAmount <= 0) {
      return NextResponse.json({ ok: false, error: "no_due" }, { status: 400 });
    }
    const pay = Math.min(amount, bill.dueAmount);
    const paidAmount = r2(bill.paidAmount + pay);
    const dueAmount = r2(bill.total - paidAmount);
    const updated = await prisma.bill.update({
      where: { id: billId },
      data: {
        paidAmount,
        dueAmount,
        // once fully settled the bill is no longer "due"
        paymentMethod: dueAmount === 0 && bill.paymentMethod === "due" ? "cash" : bill.paymentMethod,
      },
    });
    return NextResponse.json({
      ok: true,
      bill: {
        id: updated.id,
        paidAmount: updated.paidAmount,
        dueAmount: updated.dueAmount,
        total: updated.total,
      },
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
