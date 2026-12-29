import "server-only";
import { z } from "zod";

/**
 * Variáveis de ambiente do SERVIDOR. Nunca importe isto em componente de cliente
 * ("server-only" quebra o build se alguém tentar).
 *
 * Em qualquer deploy da Vercel (produção E preview), tudo é obrigatório e as proteções ficam ligadas:
 * se faltar algo, a rota falha fechada (erro 503), em vez de rodar sem proteção.
 * Só no computador de desenvolvimento (sem VERCEL_ENV ou VERCEL_ENV=development) há atalhos de teste.
 */
const vercelEnv = process.env.VERCEL_ENV;
const isProd = process.env.NODE_ENV === "production" && !!vercelEnv && vercelEnv !== "development";

const req = (name: string) => z.string({ error: `${name} não definida` }).min(1, { error: `${name} vazia` });
const opt = () => z.string().min(1).optional();

const schema = z.object({
  SITE_URL: z.url({ error: "SITE_URL precisa ser uma URL (ex.: https://patocookie.com.br)" }),
  DATABASE_URL: req("DATABASE_URL"),

  MP_ACCESS_TOKEN: req("MP_ACCESS_TOKEN"),
  MP_WEBHOOK_SECRET: req("MP_WEBHOOK_SECRET"),

  TURNSTILE_SECRET_KEY: isProd ? req("TURNSTILE_SECRET_KEY") : opt(),
  UPSTASH_REDIS_REST_URL: isProd ? req("UPSTASH_REDIS_REST_URL") : opt(),
  UPSTASH_REDIS_REST_TOKEN: isProd ? req("UPSTASH_REDIS_REST_TOKEN") : opt(),

  WHATSAPP_TOKEN: isProd ? req("WHATSAPP_TOKEN") : opt(),
  WHATSAPP_PHONE_NUMBER_ID: isProd ? req("WHATSAPP_PHONE_NUMBER_ID") : opt(),
  WHATSAPP_TEMPLATE_NAME: z.string().regex(/^[a-z0-9_]+$/).default("novo_pedido"),
  WHATSAPP_TEMPLATE_LANG: z.string().regex(/^[a-z]{2}(_[A-Z]{2})?$/).default("pt_BR"),
  OWNER_WHATSAPP_NUMBER: isProd
    ? z.string().regex(/^\d{12,13}$/, { error: "OWNER_WHATSAPP_NUMBER: só números com 55 + DDD, ex.: 5517999998888" })
    : z.string().regex(/^\d{12,13}$/).optional(),

  RESEND_API_KEY: isProd ? req("RESEND_API_KEY") : opt(),
  ALERT_EMAIL_FROM: isProd ? z.email() : z.email().optional(),
  OWNER_EMAIL: isProd ? z.email() : z.email().optional(),

  CRON_SECRET: isProd ? z.string().min(32, { error: "CRON_SECRET precisa de 32+ caracteres" }) : z.string().min(16).optional(),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

export class EnvError extends Error {}

export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    // Só os NOMES das variáveis com problema vão pro log, nunca os valores.
    const names = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new EnvError(`Configuração inválida: ${names}`);
  }
  cached = parsed.data;
  return cached;
}

/** Proteções completas ligadas (qualquer deploy na Vercel). */
export const IS_PRODUCTION = isProd;
/** Produção de verdade (dinheiro real): só aceita pagamento com live_mode=true. */
export const IS_LIVE = isProd && vercelEnv === "production";
