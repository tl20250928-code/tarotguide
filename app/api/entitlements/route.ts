import { NextResponse } from "next/server";
import { hasEntitlement, upsertEntitlement } from "@/lib/store/entitlements";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const rid = (url.searchParams.get("rid") || "").trim();
  if (!rid) {
    return NextResponse.json({ error: "missing rid" }, { status: 400 });
  }
  const ok = hasEntitlement(rid);
  return NextResponse.json({ ok });
}

export async function POST(req: Request) {
  try {
    const ct = req.headers.get("content-type") || "";
    if (!ct.includes("application/json")) {
      return NextResponse.json({ error: "Unsupported Content-Type" }, { status: 415 });
    }
    const body = await req.json().catch(() => ({}));
    const rid = typeof body?.rid === "string" ? body.rid.trim() : "";
    const tx = typeof body?.tx === "string" ? body.tx.trim() : undefined;
    if (!rid) return NextResponse.json({ error: "missing rid" }, { status: 400 });
    upsertEntitlement(rid, tx);
    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}


