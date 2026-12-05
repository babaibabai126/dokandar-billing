import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "./db";

export const SESSION_COOKIE = "bh_session";
const SESSION_DAYS = 30;

export function hashPin(pin: string): string {
  return crypto.createHash("sha256").update("bhandar::" + pin).digest("hex");
}

export async function createSession(): Promise<{ id: string; expiresAt: Date }> {
  const id = crypto.randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({ data: { id, expiresAt } });
  // cleanup expired sessions opportunistically
  await prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  return { id, expiresAt };
}

export async function getSessionFromReq(req: NextRequest): Promise<{ id: string } | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = await prisma.session.findUnique({ where: { id: token } });
  if (!row) return null;
  if (row.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { id: token } }).catch(() => {});
    return null;
  }
  return row;
}

export function setSessionCookie(res: NextResponse, token: string) {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}

/** Returns a 401 response if the request has no valid session, else null */
export async function guard(req: NextRequest): Promise<NextResponse | null> {
  const s = await getSessionFromReq(req);
  if (!s) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  return null;
}
