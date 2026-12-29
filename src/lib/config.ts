/**
 * Dados da loja. Nada aqui é segredo: tudo isso aparece no site.
 * Itens marcados TROCAR ainda dependem de confirmação da dona.
 */
export const STORE = {
  name: "Pato Cookie",
  city: "Palmeira D'Oeste",
  state: "SP",
  /** Nome como o ViaCEP devolve (para comparar sem acento/caixa). */
  cityForCepCheck: "Palmeira d'Oeste",
  leadTimeHours: 24,
  // TROCAR: @ e link reais do Instagram.
  instagramHandle: "patocookie",
  instagramUrl: "https://www.instagram.com/",
  // TROCAR: taxa de entrega em centavos. null = "a combinar".
  deliveryFeeCents: null as number | null,
  // TROCAR: endereço/bairro da retirada.
  pickupInfo: "Endereço da retirada enviado pelo WhatsApp depois da confirmação do pedido.",
  siteUrl: "https://patocookie.com.br", // TROCAR: domínio real
  /** E-mail do canal de privacidade (LGPD, encarregado). TROCAR pelo e-mail real da dona. */
  privacyEmail: "privacidade@patocookie.com.br",
} as const;

/** Máximo de unidades por pedido (soma de todos os itens). */
export const MAX_ITEMS_PER_ORDER = 50;
/** Máximo de unidades de um mesmo item. */
export const MAX_QTY_PER_ITEM = 50;
export const NOTES_MAX_CHARS = 280;
/** Teto de valor por pedido (evita abuso). 50 cookies x R$ 15 = R$ 750. */
export const MAX_ORDER_TOTAL_CENTS = 100_000;
/** Versão dos Termos/Política aceitos no checkout. Mude a data sempre que mudar o texto legal. */
export const TERMS_VERSION = "2026-12-29";
/** Validade do Pix gerado. */
export const PIX_EXPIRES_MINUTES = 30;

/** Número curto do pedido para mostrar ao cliente e à dona (derivado do UUID). */
export function orderCode(orderId: string): string {
  return `PC-${orderId.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}
