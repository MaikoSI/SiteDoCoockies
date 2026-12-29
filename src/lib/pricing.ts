import { getProductById, getSize, type Product, type ProductSize } from "@/data/products";
import type { CartItem } from "@/lib/schemas/cart";

export type PricedLine = {
  item: CartItem;
  product: Product;
  size: ProductSize;
  lineCents: number;
};

/**
 * Calcula preço a partir do CATÁLOGO, nunca de valor vindo do cliente.
 * No front serve só pra mostrar o subtotal "estimado"; na fase 2 o servidor roda a mesma lógica.
 * Itens que não existem mais no catálogo são descartados.
 */
export function priceItems(items: CartItem[]): { lines: PricedLine[]; subtotalCents: number } {
  const lines: PricedLine[] = [];
  for (const item of items) {
    const product = getProductById(item.productId);
    const size = product && getSize(product, item.size);
    if (!product || !size) continue;
    lines.push({ item, product, size, lineCents: size.priceCents * item.quantity });
  }
  return { lines, subtotalCents: lines.reduce((s, l) => s + l.lineCents, 0) };
}
