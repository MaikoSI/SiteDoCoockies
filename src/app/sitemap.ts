import type { MetadataRoute } from "next";
import { PRODUCTS } from "@/data/products";
import { STORE } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = STORE.siteUrl;
  return [
    { url: base, priority: 1 },
    { url: `${base}/cardapio`, priority: 0.9 },
    ...PRODUCTS.map((p) => ({ url: `${base}/cardapio/${p.slug}`, priority: 0.8 })),
    { url: `${base}/privacidade`, priority: 0.2 },
    { url: `${base}/termos`, priority: 0.2 },
    { url: `${base}/trocas-e-cancelamento`, priority: 0.2 },
  ];
}
