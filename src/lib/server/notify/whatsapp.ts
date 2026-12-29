import "server-only";
import { env, IS_PRODUCTION } from "../env";
import { log } from "../log";
import { TEMPLATE_PARAMS, type TemplateParams } from "./message";

const GRAPH_VERSION = "v27.0"; // conferir na doc da Meta ao atualizar

export class WhatsAppError extends Error {
  constructor(
    message: string,
    public retryable: boolean,
  ) {
    super(message);
  }
}

/** Envia o template aprovado para o WhatsApp da dona (WhatsApp Cloud API oficial). */
export async function sendOwnerTemplate(params: TemplateParams): Promise<void> {
  const e = env();
  if (!e.WHATSAPP_TOKEN || !e.WHATSAPP_PHONE_NUMBER_ID || !e.OWNER_WHATSAPP_NUMBER) {
    if (IS_PRODUCTION) throw new WhatsAppError("WhatsApp não configurado", false);
    log.info("whatsapp_simulado", { pedido: params.pedido });
    return;
  }

  const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${e.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${e.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: e.OWNER_WHATSAPP_NUMBER,
      type: "template",
      template: {
        name: e.WHATSAPP_TEMPLATE_NAME,
        language: { code: e.WHATSAPP_TEMPLATE_LANG },
        components: [
          {
            type: "body",
            parameters: TEMPLATE_PARAMS.map((name) => ({ type: "text", parameter_name: name, text: params[name] })),
          },
        ],
      },
    }),
  });

  if (res.ok) return;
  const body = (await res.json().catch(() => null)) as { error?: { code?: number; message?: string } } | null;
  const code = body?.error?.code;
  // 130429 = limite de envio; 5xx = instabilidade da Meta: vale tentar de novo.
  const retryable = res.status >= 500 || res.status === 429 || code === 130429 || code === 131000;
  throw new WhatsAppError(`Meta ${res.status} código ${code ?? "?"}`, retryable);
}
