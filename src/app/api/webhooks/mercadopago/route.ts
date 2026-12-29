import { after, type NextRequest } from "next/server";
import { env } from "@/lib/server/env";
import { clientIp, MAX_BODY_BYTES, methodNotAllowed } from "@/lib/server/http";
import { errMsg, log, maskIp } from "@/lib/server/log";
import { getPayment } from "@/lib/server/mercadopago";
import { alertReversal, notifyOwner } from "@/lib/server/notify";
import { paymentRepo } from "@/lib/server/orders/repo";
import { handleMercadoPagoWebhook } from "@/lib/server/webhook";

/**
 * Webhook do Mercado Pago. Responde rápido (o MP espera resposta em até 22 s);
 * o aviso no WhatsApp roda depois da resposta (after).
 */
export async function POST(req: NextRequest) {
  let secret: string;
  try {
    secret = env().MP_WEBHOOK_SECRET;
  } catch (e) {
    log.error("config_invalida", { err: errMsg(e) });
    return new Response(null, { status: 503 });
  }
  if (Number(req.headers.get("content-length") ?? "0") > MAX_BODY_BYTES) return new Response(null, { status: 413 });

  const url = req.nextUrl;
  // O corpo não é usado para decidir nada (só a query, que entra na assinatura).
  let type = url.searchParams.get("type") ?? url.searchParams.get("topic");
  if (!type) {
    try {
      const text = (await req.text()).slice(0, MAX_BODY_BYTES);
      const t = (JSON.parse(text) as { type?: unknown }).type;
      type = typeof t === "string" ? t : null;
    } catch {
      type = null;
    }
  }

  try {
    const result = await handleMercadoPagoWebhook(
      {
        xSignature: req.headers.get("x-signature"),
        xRequestId: req.headers.get("x-request-id"),
        dataId: url.searchParams.get("data.id") ?? url.searchParams.get("id"),
        type,
        ip: maskIp(clientIp(req)),
      },
      {
        secret,
        repo: paymentRepo,
        fetchPayment: getPayment,
        onPaid: (orderId) => after(() => notifyOwner(orderId)),
        onReversed: (orderId, status) => after(() => alertReversal(orderId, status)),
      },
    );
    return new Response(null, { status: result.status });
  } catch (e) {
    // 500 faz o Mercado Pago tentar de novo mais tarde.
    log.error("webhook_falhou", { err: errMsg(e) });
    return new Response(null, { status: 500 });
  }
}

export const GET = () => methodNotAllowed("POST");
export const PUT = GET;
export const PATCH = GET;
export const DELETE = GET;
export const OPTIONS = GET;
