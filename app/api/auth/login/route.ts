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
    // token is returned in the body AND set as cookie: if the browser drops
    // cookies (embedded preview iframe), the app stores the token in
    // localStorage and sends it via Authorization header instead.
    const res = NextResponse.json({ ok: true, token: session.id });
    setSessionCookie(res, session.id, req);
    return res;
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
