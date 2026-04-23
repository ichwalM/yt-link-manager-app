import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  // Cek DB secara ringan agar monitoring bisa mendeteksi masalah akses file/permission.
  try {
    const db = getDb();
    await db.linkEvent.count();
    return NextResponse.json({ ok: true, ts: new Date().toISOString() });
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, ts: new Date().toISOString(), error: String(e?.message ?? e) },
      { status: 500 },
    );
  }
}

