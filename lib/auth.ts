import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "./db";

export const SESSION_COOKIE = "bh_session";
const SESSION_DAYS = 30;

export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update("bhandar::pw::" + password).digest("hex");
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
  // 1) Bearer token from Authorization header — this is what makes login work
  //    inside embedded/iframe previews where browsers block cookies.
  let token: string | undefined;
  const auth = req.headers.get("authorization");
  if (auth && auth.toLowerCase().startsWith("bearer ")) {
    const t = auth.slice(7).trim();
    if (t) token = t;
  }
  // 2) fall back to the session cookie (normal browser usage)
  token = token || req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = await prisma.session.findUnique({ where: { id: token } });
  if (!row) return null;
  if (row.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { id: token } }).catch(() => {});
    return null;
  }
  return row;
}

export function setSessionCookie(res: NextResponse, token: string, req?: NextRequest) {
  // Over HTTPS (e.g. the hosted preview) use SameSite=None;Secure so the cookie
  // can survive inside embedded iframes; plain http keeps SameSite=Lax.
  const isHttps = req?.headers.get("x-forwarded-proto") === "https";
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: isHttps ? "none" : "lax",
    secure: isHttps || undefined,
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
