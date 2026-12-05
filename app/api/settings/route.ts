import { NextRequest, NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { getSettings, saveSettings } from "@/lib/setup";

export async function GET(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  const settings = await getSettings();
  return NextResponse.json({ ok: true, settings });
}

export async function PUT(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    const body = await req.json();
    if (body && typeof body === "object") {
      await saveSettings(body as Record<string, unknown>);
    }
    const settings = await getSettings();
    return NextResponse.json({ ok: true, settings });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
