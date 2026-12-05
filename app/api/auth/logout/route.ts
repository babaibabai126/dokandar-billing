import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionFromReq, clearSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getSessionFromReq(req);
  if (session) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
  }
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
