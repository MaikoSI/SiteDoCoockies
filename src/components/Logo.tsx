import Image from "next/image";

type Props = {
  variant?: "claro" | "escuro";
  className?: string;
  priority?: boolean;
  sizes?: string;
  /** Use "" quando a logo for decorativa (o nome já aparece em texto ao lado). */
  alt?: string;
};

/** Logo original da Pato Cookie (desenho mantido como a dona fez; só o fundo foi removido). */
export function Logo({ variant = "claro", className, priority, sizes = "120px", alt = "Pato Cookie" }: Props) {
  const escuro = variant === "escuro";
  return (
    <Image
      src={escuro ? "/marca/logo-fundo-escuro.png" : "/marca/logo.png"}
      width={escuro ? 1413 : 1365}
      height={escuro ? 1086 : 1038}
      alt={alt}
      className={className}
      priority={priority}
      sizes={sizes}
    />
  );
}
