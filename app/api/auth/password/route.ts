import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guard, hashPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const body = await req.json();
    const oldPassword = String(body?.oldPassword ?? "");
    const newPassword = String(body?.newPassword ?? "");
    if (newPassword.length < 4 || newPassword.length > 64) {
      return NextResponse.json({ ok: false, error: "invalid_password" }, { status: 400 });
    }
    const row = await prisma.setting.findUnique({ where: { key: "passwordHash" } });
    if (!row || row.value !== hashPassword(oldPassword)) {
      return NextResponse.json({ ok: false, error: "wrong_old" }, { status: 400 });
    }
    await prisma.setting.update({
      where: { key: "passwordHash" },
      data: { value: hashPassword(newPassword) },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
