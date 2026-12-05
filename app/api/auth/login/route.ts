import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPin, createSession, setSessionCookie } from "@/lib/auth";
import { ensureSeed } from "@/lib/setup";

export async function POST(req: NextRequest) {
  try {
    await ensureSeed();
    const body = await req.json();
    const pin = String(body?.pin ?? "");
    if (!/^\d{4}$/.test(pin)) {
      return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
    }
    const row = await prisma.setting.findUnique({ where: { key: "pinHash" } });
    if (!row || row.value !== hashPin(pin)) {
      return NextResponse.json({ ok: false, error: "wrong_pin" }, { status: 401 });
    }
    const session = await createSession();
    const res = NextResponse.json({ ok: true });
    setSessionCookie(res, session.id);
    return res;
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
