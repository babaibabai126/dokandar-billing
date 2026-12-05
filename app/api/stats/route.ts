import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guard } from "@/lib/auth";
import { ensureSeed } from "@/lib/setup";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** UTC instant of "today midnight" and "1st of month midnight" in IST */
function periodStarts(): { todayStart: Date; monthStart: Date } {
  const shifted = new Date(Date.now() + IST_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = shifted.getUTCMonth();
  const d = shifted.getUTCDate();
  return {
    todayStart: new Date(Date.UTC(y, m, d) - IST_OFFSET_MS),
    monthStart: new Date(Date.UTC(y, m, 1) - IST_OFFSET_MS),
  };
}

export async function GET(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    await ensureSeed();
    const { todayStart, monthStart } = periodStarts();

    const allProducts = await prisma.product.findMany({
      where: { active: true },
      orderBy: { stock: "asc" },
    });
    const lowStock = allProducts.filter((p) => p.stock <= p.stockAlert).slice(0, 8);

    const [todayAgg, monthAgg, dueAgg, recent, split] = await Promise.all([
      prisma.bill.aggregate({
        where: { createdAt: { gte: todayStart } },
        _sum: { total: true },
        _count: true,
      }),
      prisma.bill.aggregate({
        where: { createdAt: { gte: monthStart } },
        _sum: { total: true },
        _count: true,
      }),
      prisma.bill.aggregate({
        where: { dueAmount: { gt: 0 } },
        _sum: { dueAmount: true },
      }),
      prisma.bill.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          billNo: true,
          total: true,
          type: true,
          paymentMethod: true,
          dueAmount: true,
          createdAt: true,
        },
      }),
      prisma.bill.groupBy({
        by: ["paymentMethod"],
        where: { createdAt: { gte: todayStart } },
        _sum: { total: true },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      todaySales: todayAgg._sum.total ?? 0,
      todayCount: todayAgg._count ?? 0,
      monthSales: monthAgg._sum.total ?? 0,
      monthCount: monthAgg._count ?? 0,
      totalDue: dueAgg._sum.dueAmount ?? 0,
      lowStock,
      recent,
      todaySplit: split.map((s) => ({ method: s.paymentMethod, total: s._sum.total ?? 0 })),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
