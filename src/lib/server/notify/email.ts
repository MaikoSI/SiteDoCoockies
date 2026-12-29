import "server-only";
import { env, IS_PRODUCTION } from "../env";
import { log } from "../log";

/** E-mail de alerta para a dona quando o WhatsApp falhar de vez (via Resend). */
export async function sendOwnerAlertEmail(subject: string, text: string): Promise<void> {
  const e = env();
  if (!e.RESEND_API_KEY || !e.ALERT_EMAIL_FROM || !e.OWNER_EMAIL) {
    if (IS_PRODUCTION) throw new Error("E-mail de alerta não configurado");
    log.info("email_alerta_simulado", { assunto: subject });
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${e.RESEND_API_KEY}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({ from: e.ALERT_EMAIL_FROM, to: [e.OWNER_EMAIL], subject, text }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}`);
}
