import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { env } from "./env";

const API = "https://api.mercadopago.com";

/** Pagamento como devolvido por GET /v1/payments/{id} (só os campos que usamos). */
export const mpPaymentSchema = z.object({
  id: z.union([z.number(), z.string()]).transform(String),
  status: z.string(),
  status_detail: z.string().nullish(),
  transaction_amount: z.union([z.number(), z.string()]).transform(Number),
  currency_id: z.string(),
  external_reference: z.string().nullish(),
  payment_method_id: z.string().nullish(),
  date_approved: z.string().nullish(),
  date_of_expiration: z.string().nullish(),
  live_mode: z.boolean().nullish(),
  point_of_interaction: z
    .object({
      transaction_data: z
        .object({
          qr_code: z.string().nullish(),
          qr_code_base64: z.string().nullish(),
          ticket_url: z.string().nullish(),
        })
        .nullish(),
    })
    .nullish(),
});

export type MpPayment = z.infer<typeof mpPaymentSchema>;

export class MpError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function mpFetch(path: string, init: RequestInit & { idempotencyKey?: string } = {}): Promise<MpPayment> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${env().MP_ACCESS_TOKEN}`,
    "Content-Type": "application/json",
  };
  if (init.idempotencyKey) headers["X-Idempotency-Key"] = init.idempotencyKey;
  const res = await fetch(`${API}${path}`, { ...init, headers, signal: AbortSignal.timeout(15000), cache: "no-store" });
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    // Não propaga o corpo (pode conter dados do pagador); só o status.
    throw new MpError(`Mercado Pago respondeu ${res.status}`, res.status);
  }
  const parsed = mpPaymentSchema.safeParse(data);
  if (!parsed.success) throw new MpError("Resposta inesperada do Mercado Pago", 502);
  return parsed.data;
}

export const centsToAmount = (cents: number) => Math.round(cents) / 100;
export const amountToCents = (amount: number) => Math.round(amount * 100);

/** Data no formato que o Mercado Pago aceita: 2026-12-29T15:30:00.000-03:00 */
export function mpDate(d: Date): string {
  const sp = new Date(d.getTime() - 3 * 3600_000);
  return sp.toISOString().replace("Z", "-03:00");
}

export function getPayment(id: string): Promise<MpPayment> {
  if (!/^\d{1,20}$/.test(id)) throw new MpError("ID de pagamento inválido", 400);
  return mpFetch(`/v1/payments/${id}`, { method: "GET" });
}

type Base = { orderId: string; totalCents: number; description: string; idempotencyKey: string };

export function createPixPayment(p: Base & { payerEmail: string; expiresAt: Date }): Promise<MpPayment> {
  return mpFetch("/v1/payments", {
    method: "POST",
    idempotencyKey: p.idempotencyKey,
    body: JSON.stringify({
      transaction_amount: centsToAmount(p.totalCents),
      description: p.description,
      payment_method_id: "pix",
      external_reference: p.orderId,
      date_of_expiration: mpDate(p.expiresAt),
      payer: { email: p.payerEmail },
      statement_descriptor: "PATOCOOKIE",
    }),
  });
}

export function createCardPayment(
  p: Base & {
    token: string;
    paymentMethodId: string;
    issuerId?: string;
    payer: { email: string; identification: { type: string; number: string } };
  },
): Promise<MpPayment> {
  return mpFetch("/v1/payments", {
    method: "POST",
    idempotencyKey: p.idempotencyKey,
    body: JSON.stringify({
      transaction_amount: centsToAmount(p.totalCents),
      description: p.description,
      token: p.token,
      installments: 1,
      payment_method_id: p.paymentMethodId,
      ...(p.issuerId ? { issuer_id: p.issuerId } : {}),
      external_reference: p.orderId,
      payer: p.payer,
      statement_descriptor: "PATOCOOKIE",
    }),
  });
}

// ---------------------------------------------------------------------------
// Assinatura do webhook (x-signature)
// Formato conferido no SDK oficial "mercadopago" v3.7 (utils/webhook):
//   x-signature: "ts=<segundos>,v1=<hex>"
//   manifesto:   "id:<data.id>;request-id:<x-request-id>;ts:<ts>;" (pares ausentes são omitidos)
//   v1 = HMAC-SHA256(manifesto, segredo) em hex
// O data.id vem da query string; se for alfanumérico, a doc manda usar em minúsculas.
// ---------------------------------------------------------------------------

export type SignatureCheck =
  | { ok: true; ts: number }
  | { ok: false; reason: "ausente" | "formato" | "assinatura" | "expirada" };

export const WEBHOOK_TOLERANCE_SECONDS = 5 * 60;

export function verifyWebhookSignature(args: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string | null;
  secret: string;
  nowMs?: number;
  toleranceSeconds?: number;
}): SignatureCheck {
  const { xSignature, xRequestId, secret } = args;
  if (!xSignature) return { ok: false, reason: "ausente" };

  let ts: string | undefined;
  let v1: string | undefined;
  for (const part of xSignature.split(",")) {
    const i = part.indexOf("=");
    if (i === -1) continue;
    const k = part.slice(0, i).trim().toLowerCase();
    const v = part.slice(i + 1).trim();
    if (k === "ts") ts = v;
    if (k === "v1") v1 = v;
  }
  if (!ts || !v1 || !/^\d{1,13}$/.test(ts) || !/^[a-f0-9]{64}$/i.test(v1)) return { ok: false, reason: "formato" };

  const dataId = args.dataId && /^[a-z0-9]+$/i.test(args.dataId) ? args.dataId.toLowerCase() : args.dataId;
  const parts: string[] = [];
  if (dataId) parts.push(`id:${dataId}`);
  if (xRequestId) parts.push(`request-id:${xRequestId}`);
  parts.push(`ts:${ts}`);
  const manifest = parts.join(";") + ";";

  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(v1.toLowerCase());
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, reason: "assinatura" };

  // Proteção contra replay: aviso antigo é recusado mesmo com assinatura válida.
  const tsMs = ts.length > 10 ? Number(ts) : Number(ts) * 1000;
  const drift = Math.abs((args.nowMs ?? Date.now()) - tsMs) / 1000;
  if (drift > (args.toleranceSeconds ?? WEBHOOK_TOLERANCE_SECONDS)) return { ok: false, reason: "expirada" };

  return { ok: true, ts: Number(ts) };
}
