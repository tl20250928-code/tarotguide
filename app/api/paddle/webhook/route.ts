import { NextResponse } from "next/server";
import crypto from "crypto";
import { upsertEntitlement } from "@/lib/store/entitlements";

// Paddle Billing HMAC verification: header 'Paddle-Signature' = HMAC-SHA256(body, secret)

function verifySignature(rawBody: string, signature: string | null, secret: string | undefined): boolean {
  if (!signature || !secret) return false;
  try {
    const h = crypto.createHmac("sha256", secret);
    h.update(rawBody, "utf8");
    const expected = h.digest("hex");
    // Some setups use base64; try both
    if (signature === expected) return true;
    const b64 = Buffer.from(expected, "hex").toString("base64");
    return signature === b64;
  } catch {
    return false;
  }
}

type PaddleBillingWebhook = {
  event_type?: string;
  type?: string;
  data?: {
    id?: string;
    transaction_id?: string;
    custom_data?: Record<string, unknown> | null;
    metadata?: Record<string, unknown> | null;
  };
};

function getString(obj: Record<string, unknown> | null | undefined, key: string): string | undefined {
  if (!obj) return undefined;
  const val = obj[key];
  return typeof val === "string" ? val : undefined;
}

export async function POST(req: Request) {
  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  const signature = req.headers.get("paddle-signature") || req.headers.get("Paddle-Signature");
  const raw = await req.text();

  if (!verifySignature(raw, signature, secret)) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let event: PaddleBillingWebhook;
  try {
    event = JSON.parse(raw) as PaddleBillingWebhook;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }

  // Paddle Billing: transaction.completed
  const type = event?.event_type || event?.type || "";
  if (type === "transaction.completed") {
    const txId: string | undefined = event?.data?.id || event?.data?.transaction_id;
    const rid: string | undefined =
      getString(event?.data?.custom_data, "readingId") ||
      getString(event?.data?.metadata, "readingId") ||
      getString(event?.data?.custom_data, "rid") ||
      getString(event?.data?.metadata, "rid");
    if (rid) {
      upsertEntitlement(rid, txId);
    }
  }

  return NextResponse.json({ ok: true });
}


