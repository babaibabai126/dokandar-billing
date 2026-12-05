import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guard } from "@/lib/auth";
import { ensureSeed, getSettings } from "@/lib/setup";
import { r2 } from "@/lib/utils";

type IncomingItem = {
  productId?: number | null;
  nameBn?: string;
  nameEn?: string;
  unit?: string;
  qty: number;
  price: number;
  gstRate: number;
};

export async function GET(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, Number(sp.get("page") ?? 1));
    const pageSize = Math.min(50, Math.max(5, Number(sp.get("pageSize") ?? 20)));
    const type = sp.get("type") ?? "all";
    const q = (sp.get("q") ?? "").trim();

    const where: Record<string, unknown> = {};
    if (type === "GST" || type === "NON_GST") where.type = type;
    if (sp.get("due") === "1") where.dueAmount = { gt: 0 };
    if (q) {
      where.OR = [{ billNo: { contains: q } }, { customerName: { contains: q } }];
    }

    const [total, items] = await Promise.all([
      prisma.bill.count({ where }),
      prisma.bill.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { items: { select: { id: true } } },
      }),
    ]);
    return NextResponse.json({
      ok: true,
      total,
      page,
      pageSize,
      items: items.map((b) => ({ ...b, itemCount: b.items.length, items: undefined })),
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    await ensureSeed();
    const b = await req.json();
    const type = b?.type === "GST" ? "GST" : "NON_GST";
    const settings = await getSettings();
    const priceIncludesGst = settings.priceIncludesGst === "1";

    const incoming: IncomingItem[] = Array.isArray(b?.items) ? b.items : [];
    if (incoming.length === 0) {
      return NextResponse.json({ ok: false, error: "empty_items" }, { status: 400 });
    }

    // fetch products for stock check
    const productIds = incoming
      .map((it) => Number(it.productId))
      .filter((id) => Number.isFinite(id) && id > 0);
    const products = productIds.length
      ? await prisma.product.findMany({ where: { id: { in: productIds } } })
      : [];
    const productMap = new Map(products.map((p) => [p.id, p]));

    // stock check
    for (const it of incoming) {
      if (it.productId) {
        const p = productMap.get(Number(it.productId));
        if (p && Number(it.qty) > p.stock) {
          return NextResponse.json(
            { ok: false, error: "stock", name: p.nameBn, stock: p.stock },
            { status: 400 }
          );
        }
      }
    }

    // compute lines
    let grossSubtotal = 0;
    let taxableSum = 0;
    let gstSum = 0;
    const lines = incoming.map((it) => {
      const qty = Math.max(0, Number(it.qty) || 0);
      const price = Math.max(0, Number(it.price) || 0);
      const rate = type === "GST" ? Math.max(0, Number(it.gstRate) || 0) : 0;
      const gross = r2(price * qty);
      let taxable: number;
      let gstAmount: number;
      if (type === "GST" && rate > 0) {
        if (priceIncludesGst) {
          taxable = gross / (1 + rate / 100);
          gstAmount = gross - taxable;
        } else {
          taxable = gross;
          gstAmount = (taxable * rate) / 100;
        }
      } else {
        taxable = gross;
        gstAmount = 0;
      }
      grossSubtotal += gross;
      taxableSum += taxable;
      gstSum += gstAmount;
      return {
        // if the product was deleted while sitting in a saved draft, keep
        // the bill item as a custom line (productId null) instead of crashing
        productId: it.productId && productMap.has(Number(it.productId)) ? Number(it.productId) : null,
        nameBn: String(it.nameBn ?? "").trim() || String(it.nameEn ?? "").trim(),
        nameEn: String(it.nameEn ?? "").trim(),
        unit: String(it.unit ?? "pcs"),
        qty,
        price,
        gstRate: rate,
        taxable: r2(taxable),
        gstAmount: r2(gstAmount),
        lineTotal: r2(taxable + gstAmount),
      };
    });

    const discount = Math.min(Math.max(0, Number(b?.discount) || 0), r2(grossSubtotal));
    const ratio = grossSubtotal > 0 ? discount / grossSubtotal : 0;
    const effTaxable = taxableSum * (1 - ratio);
    const effGst = gstSum * (1 - ratio);
    const taxableTotal = r2(effTaxable);
    const cgst = r2(effGst / 2);
    const sgst = r2(effGst - effGst / 2);
    const total = r2(effTaxable + effGst);

    const paymentMethod = ["cash", "upi", "card", "bank", "due"].includes(b?.paymentMethod)
      ? b.paymentMethod
      : "cash";
    let paidAmount = total;
    let dueAmount = 0;
    if (paymentMethod === "due") {
      paidAmount = Math.min(Math.max(0, Number(b?.paidAmount) || 0), total);
      dueAmount = r2(total - paidAmount);
    }

    // sequential bill number per day: INV-YYYYMMDD-###
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const existingCount = await prisma.bill.count({
      where: { createdAt: { gte: dayStart } },
    });
    let billNo = "";
    for (let seq = existingCount + 1; ; seq++) {
      const candidate = `INV-${datePart}-${String(seq).padStart(3, "0")}`;
      const exists = await prisma.bill.findUnique({ where: { billNo: candidate } });
      if (!exists) {
        billNo = candidate;
        break;
      }
    }

    const created = await prisma.$transaction(async (tx) => {
      const bill = await tx.bill.create({
        data: {
          billNo,
          type,
          customerName: String(b?.customerName ?? "").trim(),
          customerPhone: String(b?.customerPhone ?? "").trim(),
          grossTotal: r2(grossSubtotal),
          discount,
          taxableTotal,
          cgst,
          sgst,
          total,
          paymentMethod,
          paidAmount: r2(paidAmount),
          dueAmount,
          lang: b?.lang === "en" ? "en" : "bn",
          items: {
            create: lines.map((l) => ({
              productId: l.productId,
              nameBn: l.nameBn,
              nameEn: l.nameEn,
              unit: l.unit,
              qty: l.qty,
              price: l.price,
              gstRate: l.gstRate,
              taxable: l.taxable,
              gstAmount: l.gstAmount,
              lineTotal: l.lineTotal,
            })),
          },
        },
        include: { items: true },
      });
      for (const l of lines) {
        if (l.productId) {
          // updateMany never throws on a missing row (e.g. the product was
          // deleted while it sat in a saved draft) — it just skips it
          await tx.product.updateMany({
            where: { id: l.productId },
            data: { stock: { decrement: l.qty } },
          });
        }
      }
      return bill;
    });

    return NextResponse.json({ ok: true, id: created.id, billNo: created.billNo, total: created.total });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
