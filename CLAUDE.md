# Pato Cookie: loja online de cookies artesanais

Pequeno negócio real, no Brasil. **Sempre falar com o usuário em português do Brasil.** A cada etapa, explicar em poucas linhas o que foi feito e por quê.

- **Fase 1 (atual):** design + front-end. `createOrder()` é mock.
- **Fase 2 (depois):** pagamento (Pix/Cartão), back-end, segurança. Estruturar tudo para a fase 2 encaixar sem retrabalho.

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
- Mock de pagamento: Pix → `/pedido/aguardando-pix`; cartão → `/pedido/confirmado`; e-mail começando com `recusado@` → `/pedido/recusado`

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
- Movimento discreto, sempre respeitando `prefers-reduced-motion`.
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
