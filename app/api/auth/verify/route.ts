import { NextRequest, NextResponse } from "next/server";
import { getSessionFromReq } from "@/lib/auth";
import { ensureSeed } from "@/lib/setup";

export async function GET(req: NextRequest) {
  await ensureSeed();
  const session = await getSessionFromReq(req);
  if (!session) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  return NextResponse.json({ ok: true });
}
