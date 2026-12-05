import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guard, hashPin } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const body = await req.json();
    const oldPin = String(body?.oldPin ?? "");
    const newPin = String(body?.newPin ?? "");
    if (!/^\d{4}$/.test(newPin)) {
      return NextResponse.json({ ok: false, error: "invalid_pin" }, { status: 400 });
    }
    const row = await prisma.setting.findUnique({ where: { key: "pinHash" } });
    if (!row || row.value !== hashPin(oldPin)) {
      return NextResponse.json({ ok: false, error: "wrong_old" }, { status: 400 });
    }
    await prisma.setting.update({ where: { key: "pinHash" }, data: { value: hashPin(newPin) } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
