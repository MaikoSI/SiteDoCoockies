"use client";

import { useSearchParams } from "next/navigation";

/** Mostra o nº do pedido vindo da URL, só se tiver o formato esperado. */
export function OrderNumber() {
  const raw = useSearchParams().get("pedido") ?? "";
  const id = /^PC-\d{5}$/.test(raw) ? raw : null;
  if (!id) return null;
  return (
    <p className="mt-6 text-lg">
      Número do pedido: <strong className="font-display text-2xl font-extrabold">{id}</strong>
    </p>
  );
}
