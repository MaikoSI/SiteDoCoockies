import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderStatusView } from "@/components/OrderStatusView";
import { orderIdSchema } from "@/lib/schemas/order-api";

export const metadata: Metadata = { title: "Seu pedido", robots: { index: false, follow: false } };

export default async function Pedido({ params }: PageProps<"/pedido/[id]">) {
  const parsed = orderIdSchema.safeParse((await params).id);
  if (!parsed.success) notFound();
  return <OrderStatusView orderId={parsed.data} />;
}
