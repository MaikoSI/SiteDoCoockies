/**
 * Log em JSON (aparece no painel da Vercel). Regras:
 * - nunca logar token, segredo, corpo de requisição inteiro ou dado pessoal completo;
 * - telefone, e-mail e IP sempre mascarados;
 * - eventos de segurança com o prefixo "seguranca." para filtrar fácil.
 */
type Fields = Record<string, string | number | boolean | null | undefined>;

export function maskPhone(v: string | null | undefined): string {
  if (!v) return "-";
  const d = v.replace(/\D/g, "");
  return d.length <= 4 ? "****" : `${"*".repeat(d.length - 4)}${d.slice(-4)}`;
}

export function maskEmail(v: string | null | undefined): string {
  if (!v) return "-";
  const [user, domain] = v.split("@");
  if (!domain) return "***";
  return `${user.slice(0, 1)}***@${domain}`;
}

export function maskIp(v: string | null | undefined): string {
  if (!v) return "-";
  if (v.includes(":")) return v.split(":").slice(0, 3).join(":") + ":****";
  const p = v.split(".");
  return p.length === 4 ? `${p[0]}.${p[1]}.*.*` : "***";
}

function write(level: "info" | "warn" | "error", event: string, fields: Fields = {}) {
  const line = JSON.stringify({ t: new Date().toISOString(), level, event, ...fields });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const log = {
  info: (event: string, fields?: Fields) => write("info", event, fields),
  warn: (event: string, fields?: Fields) => write("warn", event, fields),
  error: (event: string, fields?: Fields) => write("error", event, fields),
  /** Evento de segurança: assinatura inválida, rate limit, valor divergente etc. */
  security: (event: string, fields?: Fields) => write("warn", `seguranca.${event}`, fields),
};

/** Mensagem de erro segura para log (sem stack, sem objetos com dados). */
export function errMsg(e: unknown): string {
  if (e instanceof Error) return e.message.slice(0, 300);
  return String(e).slice(0, 300);
}
