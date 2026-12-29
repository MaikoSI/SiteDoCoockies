import { z } from "zod";
import { SIZE_IDS } from "@/data/products";
import { MAX_ITEMS_PER_ORDER, MAX_QTY_PER_ITEM } from "@/lib/config";

/**
 * Item do carrinho: só referência + quantidade. Nunca preço.
 * O mesmo schema valida o localStorage no cliente e o corpo do pedido no servidor (fase 2).
 */
export const cartItemSchema = z.strictObject({
  productId: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9-]+$/, { error: "Produto inválido." }),
  size: z.enum(SIZE_IDS, { error: "Tamanho inválido." }),
  quantity: z
    .number({ error: "Quantidade inválida." })
    .int({ error: "Quantidade inválida." })
    .min(1, { error: "Mínimo de 1 unidade." })
    .max(MAX_QTY_PER_ITEM, { error: `Máximo de ${MAX_QTY_PER_ITEM} unidades por sabor.` }),
});

export type CartItem = z.infer<typeof cartItemSchema>;

export const cartSchema = z
  .array(cartItemSchema)
  .min(1, { error: "Sua sacola está vazia." })
  .max(20)
  .refine((items) => items.reduce((n, i) => n + i.quantity, 0) <= MAX_ITEMS_PER_ORDER, {
    error: `Máximo de ${MAX_ITEMS_PER_ORDER} cookies por pedido. Para mais, chama no WhatsApp.`,
  });
