import crypto from "crypto";
import { getDb } from "./db";

export type Gateway = "ESEWA" | "KHALTI" | "FONEPAY" | "BANK_TRANSFER" | "CASH";

export type InitiationResult =
  | { ok: true; gateway: Gateway; redirectUrl: string; reference: string }
  | { ok: false; gateway: Gateway; reason: string };

function hmacVerify(payload: string, signature: string, secret: string): boolean {
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(signature, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Payment gateway abstraction. No gateway is faked as connected.
 * Initiation returns ok:false unless sandbox credentials are configured.
 * Webhook verification is real (HMAC) and must be used by a webhook route.
 */
export async function initiatePayment(
  gateway: Gateway,
  _reference: string,
  _amountPaise: number,
  _returnUrl: string
): Promise<InitiationResult> {
  void _reference;
  void _amountPaise;
  void _returnUrl;
  switch (gateway) {
    case "ESEWA": {
      const key = process.env.ESEWA_MERCHANT_KEY;
      if (!key) return { ok: false, gateway, reason: "eSewa not configured" };
      // Real eSewa form/redirect would be built here with the merchant key.
      return { ok: false, gateway, reason: "eSewa initiation not implemented" };
    }
    case "KHALTI": {
      const key = process.env.KHALTI_SECRET_KEY;
      if (!key) return { ok: false, gateway, reason: "Khalti not configured" };
      return { ok: false, gateway, reason: "Khalti initiation not implemented" };
    }
    case "FONEPAY": {
      const key = process.env.FONEPAY_MERCHANT_KEY;
      if (!key) return { ok: false, gateway, reason: "Fonepay not configured" };
      return { ok: false, gateway, reason: "Fonepay initiation not implemented" };
    }
    default:
      return { ok: false, gateway, reason: "offline payment — record via admin" };
  }
}

export function verifyWebhook(
  gateway: Gateway,
  rawBody: string,
  signature: string
): boolean {
  const secret =
    gateway === "ESEWA"
      ? process.env.ESEWA_WEBHOOK_SECRET
      : gateway === "KHALTI"
      ? process.env.KHALTI_WEBHOOK_SECRET
      : process.env.FONEPAY_WEBHOOK_SECRET;
  return hmacVerify(rawBody, signature, secret || "");
}

/**
 * Idempotency guard: returns true only the first time a transaction reference is seen.
 */
export function isFirstTimeTransaction(reference: string): boolean {
  const exists = getDb().prepare("SELECT id FROM payments WHERE transactionRef = ?").get(reference);
  return !exists;
}