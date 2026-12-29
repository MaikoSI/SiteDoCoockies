import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { env, IS_PRODUCTION } from "./env";
import { log, maskIp } from "./log";

/** Corpo máximo aceito nas rotas de API (o pedido inteiro cabe com folga em 16 KB). */
export const MAX_BODY_BYTES = 16 * 1024;

const NO_STORE = { "Cache-Control": "no-store" };

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE });
}

/** Erro genérico para o cliente. Detalhes só no log. */
export function fail(status: number, message: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status, headers: NO_STORE });
}

export const GENERIC_ERROR = "Não deu pra processar agora. Tenta de novo em instantes.";

export function methodNotAllowed(allowed: string) {
  return new NextResponse(null, { status: 405, headers: { Allow: allowed, ...NO_STORE } });
}

/** IP do cliente. Na Vercel, x-real-ip / x-forwarded-for são definidos pela própria plataforma. */
export function clientIp(req: NextRequest): string {
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim();
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return "0.0.0.0";
}

/**
 * CORS fechado: a API só aceita chamadas vindas do próprio site.
 * Não enviamos Access-Control-Allow-Origin, então o navegador bloqueia outros domínios,
 * e ainda recusamos aqui no servidor quem mandar Origin diferente.
 */
export function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  const site = new URL(env().SITE_URL).origin;
  if (origin === site) return true;
  if (!IS_PRODUCTION && origin && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  log.security("origem_recusada", { origin: origin ?? "ausente", ip: maskIp(clientIp(req)) });
  return false;
}

export class BodyError extends Error {
  constructor(public status: 400 | 413 | 415) {
    super(`body ${status}`);
  }
}

/** Lê o corpo como JSON, com limite de tamanho mesmo quando não há Content-Length. */
export async function readJson(req: NextRequest, maxBytes = MAX_BODY_BYTES): Promise<unknown> {
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) throw new BodyError(415);
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > maxBytes) throw new BodyError(413);
  if (!req.body) throw new BodyError(400);

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new BodyError(413);
    }
    chunks.push(value);
  }
  const text = new TextDecoder().decode(Buffer.concat(chunks));
  try {
    return JSON.parse(text);
  } catch {
    throw new BodyError(400);
  }
}

export function bodyErrorResponse(e: BodyError) {
  const msg = e.status === 413 ? "Pedido grande demais." : e.status === 415 ? "Formato não suportado." : "Dados inválidos.";
  return fail(e.status, msg);
}
