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
} as const;

/** Máximo de unidades por pedido (soma de todos os itens). */
export const MAX_ITEMS_PER_ORDER = 50;
/** Máximo de unidades de um mesmo item. */
export const MAX_QTY_PER_ITEM = 50;
export const NOTES_MAX_CHARS = 280;
