import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Bitter, Instrument_Sans } from "next/font/google";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { CaiAoRolar } from "@/components/CaiAoRolar";
import { Acessibilidade } from "@/components/Acessibilidade";
import { A11Y_BOOT } from "@/lib/a11y";
import { STORE } from "@/lib/config";
import "./globals.css";

// next/font baixa as fontes no build e serve do próprio site (o navegador não chama o Google).
const bitter = Bitter({
  subsets: ["latin"],
  variable: "--font-bitter",
  display: "swap",
});
const instrument = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(STORE.siteUrl),
  title: {
    default: `Pato Cookie: cookies assados no dia em ${STORE.city}`,
    template: "%s | Pato Cookie",
  },
  description: `Cookie grosso, casquinha crocante e o meio mole. Chocolatudo, Nutella, Red Velvet e Tradicional, com entrega em ${STORE.city}/${STORE.state}.`,
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Pato Cookie",
  },
};

export const viewport: Viewport = {
  themeColor: "#f6e9d3",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Ler os cabeçalhos faz cada página ser gerada na hora da visita: necessário para a CSP com nonce.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    // suppressHydrationWarning: o script abaixo põe atributos de acessibilidade no <html> antes do React.
    <html lang="pt-BR" className={`${bitter.variable} ${instrument.variable}`} suppressHydrationWarning>
      <head>
        {/* Texto fixo (sem conteúdo do usuário): aplica as preferências de acessibilidade antes de desenhar. */}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: A11Y_BOOT }} />
      </head>
      <body className="flex min-h-dvh flex-col antialiased">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded focus:bg-casca focus:px-4 focus:py-2 focus:text-miolo"
        >
          Pular para o conteúdo
        </a>
        <Header />
        <CaiAoRolar />
        <main id="conteudo" className="anima-pagina flex-1">
          {children}
        </main>
        <Footer />
        <CartDrawer />
        <Acessibilidade />
      </body>
    </html>
  );
}
