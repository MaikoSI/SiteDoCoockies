/**
 * Catálogo da Pato Cookie.
 *
 * - IDs são estáveis: nunca renomeie um ID já publicado (pedidos antigos apontam pra ele).
 * - Preços em CENTAVOS (inteiro). R$ 15,00 = 1500.
 * - Na fase 2 este arquivo vira a fonte do servidor; o cliente nunca é fonte de verdade de preço.
 */

export const SIZE_IDS = ["tradicional"] as const;
export type SizeId = (typeof SIZE_IDS)[number];

export const SIZE_LABELS: Record<SizeId, string> = {
  tradicional: "Tradicional",
};

export type ProductSize = {
  id: SizeId;
  /** Preço em centavos. */
  priceCents: number;
  /** Descrição curta do tamanho, ex.: "uns 120 g". */
  note: string;
};

export type ProductPhoto = {
  src: string;
  alt: string;
  /** true enquanto não houver foto real do produto da Pato Cookie. */
  placeholder: boolean;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  /** Uma linha, usada no cardápio e nos cards. */
  short: string;
  /** Parágrafos da página do produto. */
  description: string[];
  sizes: ProductSize[];
  photo: ProductPhoto | null;
  /** Cor do bloco quando não há foto (token CSS). */
  placeholderTone: "massa" | "gota" | "velvet";
};

// TROCAR_POR_FOTO_REAL: as fotos abaixo são de domínio público (CC0, Wikimedia Commons),
// só para o layout não ficar vazio. Não são cookies da Pato Cookie.
export const PRODUCTS: Product[] = [
  {
    id: "cookie-chocolatudo",
    slug: "chocolatudo",
    name: "Chocolatudo",
    short: "Massa de cacau e pedaço de chocolate por dentro e por fora.",
    description: [
      "Massa de cacau escura, com pedaço de chocolate meio amargo misturado e mais um pouco por cima.",
      "Pra quem acha que nunca é chocolate demais.",
      // TROCAR: confirmar descrição e ingredientes com a dona.
    ],
    sizes: [{ id: "tradicional", priceCents: 1500, note: "uns 120 g" }],
    photo: {
      src: "/fotos/TROCAR_POR_FOTO_REAL-chocolatudo.jpg",
      alt: "Cookie de chocolate escuro com pedaços de chocolate branco, segurado na mão",
      placeholder: true,
    },
    placeholderTone: "gota",
  },
  {
    id: "cookie-nutella",
    slug: "nutella",
    name: "Nutella",
    short: "Recheado de Nutella no meio, escorre quando você parte.",
    description: [
      "Massa dourada com uma colherada generosa de Nutella escondida no meio.",
      "Esquenta 10 segundinhos no micro-ondas antes de partir.",
      // TROCAR: confirmar descrição com a dona.
    ],
    sizes: [{ id: "tradicional", priceCents: 1500, note: "uns 120 g" }],
    photo: null,
    placeholderTone: "massa",
  },
  {
    id: "cookie-red-velvet",
    slug: "red-velvet",
    name: "Red Velvet",
    short: "Massa vermelha com gotas de chocolate branco.",
    description: [
      "Massa red velvet, com aquele toque de cacau, e gotas de chocolate branco.",
      "Bonito de abrir e mais bonito ainda de comer.",
      // TROCAR: confirmar descrição com a dona.
    ],
    sizes: [{ id: "tradicional", priceCents: 1500, note: "uns 120 g" }],
    photo: null,
    placeholderTone: "velvet",
  },
  {
    id: "cookie-tradicional",
    slug: "tradicional",
    name: "Tradicional",
    short: "Massa dourada e gota de chocolate. O clássico.",
    description: [
      "Massa de manteiga dourada, casquinha crocante e o meio ainda mole, com gota de chocolate.",
      "Se é sua primeira vez aqui, começa por esse.",
      // TROCAR: confirmar descrição com a dona.
    ],
    sizes: [{ id: "tradicional", priceCents: 1500, note: "uns 120 g" }],
    photo: {
      src: "/fotos/TROCAR_POR_FOTO_REAL-tradicional.jpg",
      alt: "Cookie grande e dourado com gotas de chocolate, segurado na mão",
      placeholder: true,
    },
    placeholderTone: "massa",
  },
];

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function getProductById(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function getSize(product: Product, sizeId: string): ProductSize | undefined {
  return product.sizes.find((s) => s.id === sizeId);
}

/** ID do item vendável (produto + tamanho), ex.: "cookie-nutella-tradicional". */
export function skuId(productId: string, sizeId: SizeId): string {
  return `${productId}-${sizeId}`;
}

export function lowestPriceCents(product: Product): number {
  return Math.min(...product.sizes.map((s) => s.priceCents));
}
