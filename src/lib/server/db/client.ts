import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../env";
import * as schema from "./schema";

declare global {
  var __patoDb: ReturnType<typeof drizzle<typeof schema>> | undefined;
}

/**
 * Conexão única por instância. Em produção (Neon) exige SSL; local (Docker) não.
 * Todas as consultas passam pelo Drizzle, que usa parâmetros: nada de SQL montado com texto.
 */
export function db() {
  if (globalThis.__patoDb) return globalThis.__patoDb;
  const url = env().DATABASE_URL;
  const isLocal = /@(localhost|127\.0\.0\.1)(:\d+)?\//.test(url);
  const client = postgres(url, {
    ssl: isLocal ? false : "require",
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false, // compatível com o pooler do Neon
  });
  globalThis.__patoDb = drizzle(client, { schema });
  return globalThis.__patoDb;
}
