import "server-only";
import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { env } from "./env";
import { clientIp } from "./http";
import { log, maskIp } from "./log";

/** A Vercel chama os crons com "Authorization: Bearer <CRON_SECRET>". Qualquer outro é recusado. */
export function isCronAuthorized(req: NextRequest): boolean {
  const secret = env().CRON_SECRET;
  const got = req.headers.get("authorization") ?? "";
  const ok = !!secret && got.length === `Bearer ${secret}`.length && timingSafeEqual(Buffer.from(got), Buffer.from(`Bearer ${secret}`));
  if (!ok) log.security("cron_nao_autorizado", { ip: maskIp(clientIp(req)) });
  return ok;
}
