import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { env, IS_PRODUCTION } from "./env";

export type LimitName = "orders" | "pay" | "status";

const RULES: Record<LimitName, { tokens: number; window: `${number} m` | `${number} s` }> = {
  orders: { tokens: 5, window: "10 m" }, // 5 pedidos novos a cada 10 min por IP
  pay: { tokens: 10, window: "10 m" }, // tentativas de pagamento
  status: { tokens: 60, window: "1 m" }, // consulta de status (a tela faz polling)
};

let limiters: Record<LimitName, Ratelimit> | null = null;

function upstash() {
  if (limiters) return limiters;
  const e = env();
  if (!e.UPSTASH_REDIS_REST_URL || !e.UPSTASH_REDIS_REST_TOKEN) return null;
  const redis = new Redis({ url: e.UPSTASH_REDIS_REST_URL, token: e.UPSTASH_REDIS_REST_TOKEN });
  limiters = Object.fromEntries(
    (Object.keys(RULES) as LimitName[]).map((name) => [
      name,
      new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(RULES[name].tokens, RULES[name].window),
        prefix: `pato:rl:${name}`,
        analytics: false,
      }),
    ]),
  ) as Record<LimitName, Ratelimit>;
  return limiters;
}

// Só em desenvolvimento, sem Upstash: contador em memória (não serve em produção).
const memory = new Map<string, number[]>();
function memoryLimit(name: LimitName, key: string): boolean {
  const { tokens, window } = RULES[name];
  const [n, unit] = window.split(" ");
  const ms = Number(n) * (unit === "m" ? 60_000 : 1000);
  const now = Date.now();
  const k = `${name}:${key}`;
  const hits = (memory.get(k) ?? []).filter((t) => now - t < ms);
  hits.push(now);
  memory.set(k, hits);
  return hits.length <= tokens;
}

/** true = pode seguir; false = estourou o limite. */
export async function allow(name: LimitName, key: string): Promise<boolean> {
  const l = upstash();
  if (!l) {
    if (IS_PRODUCTION) throw new Error("Rate limit sem Upstash em produção");
    return memoryLimit(name, key);
  }
  const { success } = await l[name].limit(key);
  return success;
}
