import type { NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/server/cron";
import { json, methodNotAllowed } from "@/lib/server/http";
import { errMsg, log } from "@/lib/server/log";
import { anonymizeOlderThan } from "@/lib/server/orders/repo";

/** LGPD: prazo de retenção dos dados pessoais (confirmar com contador/advogado). */
export const RETENTION_DAYS = 180;

export async function GET(req: NextRequest) {
  if (!isCronAuthorized(req)) return new Response(null, { status: 401 });
  try {
    const anonimizados = await anonymizeOlderThan(RETENTION_DAYS);
    log.info("cron_retencao", { anonimizados, dias: RETENTION_DAYS });
    return json({ ok: true, anonimizados });
  } catch (e) {
    log.error("cron_retencao_falhou", { err: errMsg(e) });
    return json({ ok: false }, 500);
  }
}

export const POST = () => methodNotAllowed("GET");
