# Pato Cookie: loja online de cookies artesanais

Pequeno negócio real, no Brasil. **Sempre falar com o usuário em português do Brasil.** A cada etapa, explicar em poucas linhas o que foi feito e por quê.

- **Fase 1 (feita):** design + front-end.
- **Fase 2 (feita no código, falta configurar contas):** Mercado Pago (Pix + cartão), aviso no WhatsApp da dona, segurança. Ver `DEPLOY.md`, `SEGURANCA.md`, `O-QUE-FAZER-SE.md`.

## Dados do negócio (confirmados em 2026-12-29)

- Nome: **Pato Cookie**. Cidade: **Palmeira D'Oeste/SP**, entrega em todos os bairros (limite da área: dona ainda vai confirmar)
- Sabores: **Chocolatudo, Red Velvet, Nutella, Tradicional**. Preço provisório: **R$ 15 (1500 centavos) cada**; dona muda depois
- Encomenda com **24h de antecedência**
- Ainda pendente: taxa de entrega, retirada no local, @ do Instagram (usar link provisório), fotos reais (usar fotos de licença livre marcadas `TROCAR_POR_FOTO_REAL`)
- Logo: usar o arquivo enviado como está (sem vetorizar). Versão com fundo transparente gerada por recorte do fundo preto, sem mexer no desenho

## Stack (não trocar sem perguntar)

- Next.js (App Router, versão estável mais recente) + TypeScript `strict`
- Tailwind CSS, com tokens de cor/tipografia em variáveis CSS
- `next/font` (fontes auto-hospedadas, `display: swap`; nunca chamar Google Fonts pelo navegador)
- `next/image` para todas as imagens
- Zod para validação, com schemas em `src/lib/schemas/` compartilhados entre front e back
- Carrinho no cliente (Context ou Zustand), persistido em `localStorage` **apenas com `{ productId, size, quantity }`**. Preço NUNCA é fonte de verdade no cliente: sempre vem do servidor.
- Hospedagem: Vercel

## Decisões já tomadas (fase 1)

- Fontes: **Bitter** (títulos, slab serif, conversa com a letra "varsity" da logo) + **Instrument Sans** (texto), via `next/font/google`
- Acento único: **roxo da faixa** `--faixa #5B3F6E`, sempre chapado. Tokens em `src/app/globals.css`
- Toques artesanais usados (limite atingido, não adicionar outros): **mordida** (`.mordida`), **faixa** de preço (`.faixa`), **carimbo** nas telas de status
- Sem analytics → sem banner de cookies. Se adicionar analytics, criar banner LGPD com Aceitar/Recusar iguais e bloquear o script até o aceite
- Next.js 16 com `cacheComponents`: não usar `dynamicParams`/`runtime`; `params` é Promise; não usar `new Date()` em render de componente pré-renderizado (só no cliente após hidratação); `useSearchParams` dentro de `<Suspense>`. Ler `node_modules/next/dist/docs/` antes de usar API nova (ver `AGENTS.md`)
- Sacola fora do Zod no cliente (peso de JS): `src/lib/cart-store.ts` repete as regras do `cartItemSchema` à mão. Se mudar uma, mudar a outra
- CEP: Palmeira D'Oeste tem CEP por rua (ex.: 15724-012); 15720-000 não existe no ViaCEP
- ~~Mock de pagamento~~ (substituído na fase 2)

## Decisões da fase 2

- Mercado Pago **Checkout Bricks**: Card Payment Brick (só token chega ao servidor, 1x) + Pix criado no servidor com QR na nossa tela `/pedido/[id]`
- Fluxo: `POST /api/orders` (cria pending) → `POST /api/orders/[id]/pay` → webhook `/api/webhooks/mercadopago` (HMAC + reconsulta na API) → `paid` → WhatsApp (3 tentativas) → e-mail de alerta (Resend) se falhar
- Banco: Postgres (Neon) via `postgres` (postgres.js) + Drizzle; migrations SQL escritas à mão em `db/migrations/` (drizzle-kit removido por vulnerabilidades)
- WhatsApp Cloud API oficial, template `novo_pedido` com variáveis nomeadas (ver `src/lib/server/notify/message.ts` e DEPLOY.md). Remetente: chip novo; a dona só recebe
- CSP com nonce em `src/proxy.ts` ⇒ todas as páginas dinâmicas (`connection()` no layout); `cacheComponents` desligado de propósito
- `IS_PRODUCTION` (env.ts) = qualquer deploy Vercel (prod e preview): proteções todas ligadas. Atalhos de teste só local
- Crons diários (limite do plano Hobby): reconcile 12h UTC, retenção (anonimiza 180 dias) 7h UTC
- Testes: `npm test` (vitest, `tests/`)
- Botão **Acessibilidade** (`src/components/Acessibilidade.tsx`, `src/lib/a11y.ts`), canto inferior esquerdo: parar animações, lupa (texto 100/125/150%), alto contraste, Libras (VLibras oficial do governo, carregado SÓ quando a pessoa liga). Preferências em localStorage, aplicadas antes de desenhar por um script fixo no `<head>` com nonce. Atributos no `<html>`: `data-movimento`, `data-texto`, `data-contraste`. Toda animação nova precisa respeitar `data-movimento="reduzido"` além do `prefers-reduced-motion` (use `motionOff()`)
- CSP do VLibras (testado): frame/img/connect/font em `vlibras.gov.br` (+ subdomínios) e só a pasta `cdn.jsdelivr.net/gh/spbgovbr-vlibras/`. O servidor de tradução do governo às vezes cai ("Translation Core Unavailable"): não é erro nosso
- Layout precisa caber com texto a 150% em 360px (header quebra linha; grids com `minmax` em rem)

## Organização do código

- Catálogo: `src/data/products.ts`, IDs estáveis (ex.: `cookie-nutella-gigante`), preços em **centavos (inteiro)**
- Schemas Zod: `src/lib/schemas/` (checkout, endereço, item do carrinho)
- `createOrder()` em `src/lib/api.ts` (mock na fase 1, API real na fase 2)
- Componentes pequenos e reutilizáveis em `src/components/`
- Fotos que faltam: placeholder marcado `TROCAR_POR_FOTO_REAL`. Nunca usar banco de imagem genérico nem imagem gerada por IA.

## Identidade visual

- **A logo manda em tudo.** Se a logo e qualquer regra de design entrarem em conflito, a logo vence. Não redesenhar nem "limpar" a logo. Vetorização só com aprovação do usuário.
- Logo original: `LOGOsite.jpeg` (cookie mordido, pato branco, faixa roxa "PATO COOKIE" em letra estilo college/varsity, contorno marrom).
- Cores vêm do produto e da logo: massa dourada, chocolate amargo, creme/manteiga, roxo da faixa como acento. Fundo creme quente (não `#fff`), texto quase-preto quente (não `#000`). Tudo em tokens CSS, contraste WCAG AA verificado.
- Clima: padaria artesanal / confeitaria de bairro com capricho editorial (papel kraft, etiqueta carimbada, cardápio à mão, revista de comida).
- Detalhes artesanais (carimbo, etiqueta, sublinhado SVG, textura de papel): **no máximo 2–3 no site inteiro**.
- Foto é a estrela: grande, close, luz quente.
- Animações variadas (pedido da dona em 2026-12-29): carimbo que bate, QR do Pix respirando, logo rolando no hero, pato que balança no hover, cardápio entrando item a item, revelação ao rolar (`animation-timeline: view()`), migalhas ao pôr na sacola. Cada cookie (foto + textos) **cai e quica no lugar** ao aparecer na tela: classes `.cai-foto`/`.cai-texto` (+ `.cai-2..4` para escalonar, `--lado` 1/-1 para o giro), disparadas por `src/components/CaiAoRolar.tsx` (IntersectionObserver), com duração ligada à velocidade da rolagem (devagar = câmera lenta 2,6 s; rápido = 0,55 s). Não usar animação presa à rolagem (`animation-timeline`) em itens que podem já estar na tela ao abrir: ficam parados no meio. Tudo em CSS em `globals.css`, dentro de `@media (prefers-reduced-motion: no-preference)`: quem pede menos movimento vê tudo parado.
- Texto com voz de gente (como a dona falaria no Instagram), frases curtas e específicas sobre o produto.

### Proibido ("cara de site de IA")

- Gradiente roxo/azul/rosa, blobs borrados, glassmorphism, neon, brilho
- Hero genérico (frase vazia + 2 botões + imagem à direita)
- Fileira de 3 cards iguais com ícone + título + texto
- Emoji como ícone ou enfeite
- Inter, Poppins ou Montserrat como fonte principal
- Tudo centralizado, mesmo border-radius grande e mesma sombra suave em tudo
- Texto de marketing vazio ("experiência única", "qualidade incomparável")
- Depoimentos inventados (só reais, fornecidos pelo usuário)

## Qualidade

- Mobile-first; testar em 360, 390, 768 e 1280px
- Acessibilidade: HTML semântico, `alt` em toda imagem, foco visível, teclado, labels, contraste AA
- Lighthouse mobile ≥ 90 em Performance, Acessibilidade, Boas Práticas e SEO
- SEO: metadata por página, Open Graph com foto do cookie, `lang="pt-BR"`
- `npm run build` e `npm run lint` sem erros antes de dar algo como pronto

## Segurança (já na fase 1)

- Nunca `dangerouslySetInnerHTML` com conteúdo do usuário
- Todo campo de formulário tem limite de tamanho e validação Zod
- Quantidade por item limitada (máx. 50 por pedido)
- Observações do pedido com limite de caracteres
- Nenhuma chave/token/segredo no front-end; nenhuma variável `NEXT_PUBLIC_` com segredo
- `.gitignore` com `.env*` desde o início
- Não instalar pacote desconhecido ou com poucos downloads sem avisar. Preferir poucas dependências.

## LGPD

- Checkout: checkbox de consentimento **desmarcado por padrão**, com links para Termos e Privacidade; botão de pagar desabilitado até marcar
- Aviso de cookies só se houver algo além do estritamente necessário; "Aceitar" e "Recusar" com o mesmo destaque; nada não-essencial carrega antes do aceite
- Páginas legais com `REVISAR COM ADVOGADO ANTES DE PUBLICAR` no topo
