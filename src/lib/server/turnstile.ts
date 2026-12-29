import "server-only";
import { env, IS_PRODUCTION } from "./env";
import { errMsg, log } from "./log";

// Chave secreta de TESTE oficial da Cloudflare (sempre aprova). Só fora de produção.
const DEV_TEST_SECRET = "1x0000000000000000000000000000000AA";

/** Valida no servidor o token do Cloudflare Turnstile (prova de que não é robô). */
export async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const secret = env().TURNSTILE_SECRET_KEY ?? (IS_PRODUCTION ? undefined : DEV_TEST_SECRET);
  if (!secret) return false;
  try {
    const body = new URLSearchParams({ secret, response: token, remoteip: ip });
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json()) as { success?: boolean; hostname?: string; "error-codes"?: string[] };
    if (!data.success) {
      log.security("turnstile_recusado", { codes: (data["error-codes"] ?? []).join(",") });
      return false;
    }
    if (IS_PRODUCTION && data.hostname !== new URL(env().SITE_URL).hostname) {
      log.security("turnstile_hostname_divergente", { hostname: data.hostname ?? "-" });
      return false;
    }
    return true;
  } catch (e) {
    log.error("turnstile_falhou", { err: errMsg(e) });
    return false;
  }
}
