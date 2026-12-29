import Image from "next/image";
import type { Product } from "@/data/products";

type Props = {
  product: Product;
  sizes: string;
  /** Classe de proporção, ex.: "aspect-[4/5]". */
  ratio?: string;
  bite?: "grande" | "pequena" | false;
  priority?: boolean;
  className?: string;
};

const tones: Record<Product["placeholderTone"], string> = {
  massa: "bg-massa text-casca",
  gota: "bg-gota text-miolo",
  velvet: "bg-velvet text-miolo",
};

/**
 * Foto do produto. Sem foto, mostra um bloco na cor do sabor marcado TROCAR_POR_FOTO_REAL,
 * em vez de imagem de banco ou gerada por IA.
 */
export function ProductPhoto({ product, sizes, ratio = "aspect-[4/5]", bite = false, priority, className = "" }: Props) {
  const biteClass = bite === "grande" ? "mordida" : bite === "pequena" ? "mordida mordida-pequena" : "";
  const base = `foto-zoom relative overflow-hidden ${ratio} ${biteClass} ${className}`;

  if (!product.photo) {
    return (
      <div
        className={`${base} foto-falta ${tones[product.placeholderTone]} grid place-items-center p-4 text-center`}
        role="img"
        aria-label={`Foto do cookie ${product.name} em breve`}
      >
        <span className="font-display text-xl font-extrabold leading-tight sm:text-2xl">
          {product.name}
          <span className="mt-2 block font-sans text-[0.625rem] font-medium break-all opacity-80">TROCAR_POR_FOTO_REAL</span>
        </span>
      </div>
    );
  }

  return (
    <div className={`${base} bg-massa`}>
      <Image
        src={product.photo.src}
        alt={product.photo.alt}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
        data-placeholder={product.photo.placeholder ? "TROCAR_POR_FOTO_REAL" : undefined}
      />
    </div>
  );
}
