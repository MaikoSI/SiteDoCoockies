import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { orderCode } from "@/lib/config";
import { orderRequestSchema } from "@/lib/schemas/order-api";
import { env } from "@/lib/server/env";
import { BodyError, bodyErrorResponse, clientIp, fail, GENERIC_ERROR, json, methodNotAllowed, readJson, sameOrigin } from "@/lib/server/http";
import { errMsg, log, maskIp } from "@/lib/server/log";
import { buildOrder } from "@/lib/server/orders/build";
import { insertOrder } from "@/lib/server/orders/repo";
import { allow } from "@/lib/server/ratelimit";
import { verifyTurnstile } from "@/lib/server/turnstile";

/** Cria o pedido (status pending). Não cobra nada ainda. */
export async function POST(req: NextRequest) {
  try {
    env();
  } catch (e) {
    log.error("config_invalida", { err: errMsg(e) });
    return fail(503, GENERIC_ERROR);
  }
  if (!sameOrigin(req)) return fail(403, "Origem não permitida.");

  const ip = clientIp(req);
  try {
    if (!(await allow("orders", ip))) {
      log.security("rate_limit", { rota: "orders", ip: maskIp(ip) });
      return fail(429, "Muitos pedidos seguidos. Espera uns minutinhos e tenta de novo.");
    }

    let body: unknown;
    try {
      body = await readJson(req);
    } catch (e) {
      if (e instanceof BodyError) return bodyErrorResponse(e);
      throw e;
    }

    const parsed = orderRequestSchema.safeParse(body);
    if (!parsed.success) {
      const consentMissing = parsed.error.issues.some((i) => i.path[0] === "consent");
      const extraFields = parsed.error.issues.some((i) => i.code === "unrecognized_keys");
      if (extraFields) log.security("campos_extras", { ip: maskIp(ip) });
      return fail(
        400,
        consentMissing
          ? "Para continuar, aceite os Termos de Uso e a Política de Privacidade."
          : "Alguns dados do pedido estão inválidos. Confere o formulário.",
      );
    }

    if (!(await verifyTurnstile(parsed.data.turnstileToken, ip))) {
      return fail(403, "Não conseguimos confirmar que você não é um robô. Recarrega a página e tenta de novo.");
    }

    const built = buildOrder(parsed.data);
    if (!built.ok) {
      if (built.reason === "teto_excedido") log.security("teto_excedido", { ip: maskIp(ip) });
      return fail(400, built.reason === "teto_excedido" ? "Pedido acima do limite do site. Chama a gente no WhatsApp." : "Algum item da sacola não existe mais. Revisa a sacola.");
    }

    const id = randomUUID();
    await insertOrder(id, built.draft, ip);
    log.info("pedido_criado", { orderId: id, totalCents: built.draft.totalCents, metodo: built.draft.paymentMethod });
    return json({ ok: true, orderId: id, code: orderCode(id), totalCents: built.draft.totalCents }, 201);
  } catch (e) {
    log.error("criar_pedido_falhou", { err: errMsg(e) });
    return fail(500, GENERIC_ERROR);
  }
}

export const GET = () => methodNotAllowed("POST");
export const PUT = GET;
export const PATCH = GET;
export const DELETE = GET;
export const OPTIONS = GET;
