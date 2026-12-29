# Segurança da Pato Cookie, explicada sem tecniquês

Nenhum site é 100% inviolável. O objetivo aqui é: **ninguém consegue levar cookie sem pagar, ninguém vê dados de outro
cliente, e se algo der errado a gente percebe e consegue consertar.** Cada item diz o que é, com que se parece no
dia a dia, qual ataque impede e onde está no código.

| # | Proteção | Analogia | Impede | Onde |
|---|---|---|---|---|
| 1 | **Cartão tokenizado** | O cliente passa o cartão na maquininha do Mercado Pago; a loja só recebe o comprovante. | Vazamento de número de cartão (nós nunca o temos). | `src/components/CardPayment.tsx` |
| 2 | **Preço calculado no servidor** | O caixa confere o preço na tabela da loja, não na etiqueta que o cliente trouxe. | Cliente editar o preço no navegador e pagar R$ 0,01. | `src/lib/server/orders/build.ts` |
| 3 | **Schema estrito (campos extras = recusa)** | Formulário de papel: campo que não existe no formulário não é aceito. | Mandar `"preco": 1` ou outros campos escondidos. | `src/lib/schemas/*.ts` (`z.strictObject`) |
| 4 | **Assinatura do webhook (HMAC)** | Carta com lacre que só o Mercado Pago tem. | Alguém fingir ser o Mercado Pago e dizer "foi pago". | `src/lib/server/mercadopago.ts` (`verifyWebhookSignature`) |
| 5 | **Aviso antigo recusado (5 min)** | Cheque com data vencida não vale. | Reenviar um aviso verdadeiro antigo (replay). | mesmo arquivo, `WEBHOOK_TOLERANCE_SECONDS` |
| 6 | **Não confiar no aviso: perguntar ao Mercado Pago** | Recebeu recado "já paguei"? Abre o app do banco e confere. | Corpo de webhook forjado ou alterado. | `src/lib/server/webhook.ts` + `orders/sync.ts` |
| 7 | **Valor e moeda conferidos centavo por centavo** | Conferir se o Pix que caiu é do valor certo. | Pagar R$ 1 num pedido de R$ 45 com a referência certa. | `src/lib/server/orders/sync.ts` (`divergente`) |
| 8 | **Idempotência (uma vez só)** | Carimbo "PAGO" só se carimba uma vez. | Mensagem duplicada, cobrança duplicada. | `markPaid`/`claimNotification` em `orders/repo.ts`; `X-Idempotency-Key` em `mercadopago.ts` |
| 9 | **Limites de quantidade e valor** | "Máximo 50 cookies por pedido, R$ 1.000." | Pedido absurdo para fraude/teste de cartão. | `src/lib/config.ts`, schemas, `build.ts`, banco (`CHECK`) |
| 10 | **Segredos só na Vercel** | Chave do cofre fica no cofre, não colada na porta. | Vazamento ao publicar o código no GitHub. | `.gitignore` (`.env*`), `.env.example` só com nomes |
| 11 | **Nada secreto em `NEXT_PUBLIC_`** | O que está na vitrine todo mundo vê. | Chave secreta aparecendo no navegador. | `src/lib/public-keys.ts` (só chaves públicas) |
| 12 | **Histórico do git verificado** | Conferir se não ficou senha num papel velho da gaveta. | Segredo antigo esquecido no histórico. | feito antes do 1º deploy (ver relatório) |
| 13 | **Validação Zod com tamanho máximo em tudo** | Campo "nome" com 80 letras no máximo. | Textos gigantes, dados malformados. | `src/lib/schemas/` |
| 14 | **Banco só por consultas parametrizadas (ORM)** | O pedido do cliente vai num envelope; nunca é lido como ordem. | SQL injection. | `src/lib/server/orders/repo.ts` (Drizzle) |
| 15 | **Texto do cliente limpo antes do WhatsApp** | Tirar rabiscos do bilhete antes de entregar. | Quebrar/forjar a mensagem com quebras de linha, `*`, `{{}}`. | `src/lib/server/sanitize.ts` |
| 16 | **Limite de pedidos por IP** | "Máximo 5 pedidos a cada 10 minutos por pessoa." | Robô criando milhares de pedidos / testando cartões. | `src/lib/server/ratelimit.ts` |
| 17 | **Turnstile (anti-robô)** | Porteiro que olha se é gente. | Robôs automatizados. | `src/components/Turnstile.tsx`, `src/lib/server/turnstile.ts` |
| 18 | **Tamanho máximo do corpo (16 KB)** | Caixa de correio que não aceita pacote gigante. | Travar o servidor com envios enormes. | `src/lib/server/http.ts` (`readJson`) |
| 19 | **HTTPS + HSTS** | Sempre conversar em sala fechada, e o navegador decora isso. | Alguém no Wi-Fi público espionar ou alterar a página. | `next.config.ts` |
| 20 | **CSP com nonce** | Lista de quem pode entrar na cozinha; senha nova a cada visita. | Script malicioso injetado (XSS) roubar dados do checkout. | `src/proxy.ts` |
| 21 | **Cabeçalhos de segurança** (`nosniff`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`) | Trancas extras nas janelas. | Site falso embutir a loja (clickjacking), vazamento de endereço, acesso a câmera/microfone. | `next.config.ts`, `src/proxy.ts` |
| 22 | **CORS/origem fechada** | Só aceita pedido vindo do balcão da própria loja. | Outro site mandar pedidos em nome do visitante (CSRF). | `sameOrigin()` em `src/lib/server/http.ts` |
| 23 | **Sem cookies de sessão, sem login, sem admin, sem upload** | Não existe porta dos fundos para arrombar. | Roubo de sessão, senha fraca de admin, arquivo malicioso. | (ausência proposital) |
| 24 | **Erros genéricos para o cliente** | O atendente diz "deu um problema", não lê o manual interno em voz alta. | Atacante descobrir detalhes internos pelo erro. | `GENERIC_ERROR` em `http.ts` |
| 25 | **Logs mascarados** | Anotar "cliente final 8888", não o telefone inteiro. | Vazamento de dados pessoais pelos registros. | `src/lib/server/log.ts` |
| 26 | **Eventos de segurança registrados** | Livro de ocorrências da portaria. | Ataque passar despercebido. | `log.security(...)` (`seguranca.*` nos logs da Vercel) |
| 27 | **Usuário do banco com permissão mínima** | Funcionário com chave só da despensa, não do cofre. | Invasor apagar tudo ou mexer no esquema. | `db/migrations/0002_app_role.sql` |
| 28 | **Conexão do banco com SSL** | Malote lacrado entre loja e depósito. | Espionagem da conexão com o banco. | `src/lib/server/db/client.ts` |
| 29 | **Rotas só com os métodos necessários (405)** | Porta só abre no sentido certo. | Uso inesperado das rotas. | `export const GET = () => methodNotAllowed(...)` nas rotas |
| 30 | **Crons protegidos por segredo** | Só o relógio da Vercel tem a chave. | Estranho disparar rotinas internas. | `src/lib/server/cron.ts` |
| 31 | **Consentimento LGPD obrigatório no servidor** | Sem assinatura no termo, não tem pedido. | Pedido sem consentimento (risco legal). | `consent: z.literal(true)` no schema |
| 32 | **Anonimização após 180 dias** | Picar a papelada velha. | Guardar dados pessoais além do necessário. | `src/app/api/cron/retention/route.ts` |
| 33 | **Dependências auditadas + Dependabot** | Conferir validade dos ingredientes. | Biblioteca com falha conhecida. | `npm audit`, `.github/dependabot.yml`, lockfile no git |
| 34 | **Ambientes separados** | Treino com dinheiro de brinquedo; produção com dinheiro de verdade. | Cobrança real em teste ou teste em produção. | `env.ts` (`isProd`), variáveis por ambiente na Vercel |
| 35 | **Estorno/contestação vira alerta** | Cheque que voltou: o banco avisa e você não entrega a mercadoria. | Pagar, receber o cookie e depois contestar no cartão. | `markReversed` + `alertReversal` |
| 36 | **Pagamento de teste não vale na loja real** | Dinheiro de brinquedo não passa no caixa de verdade. | Usar pagamento de sandbox para "pagar" pedido real. | `live_mode` em `orders/sync.ts` |
| 37 | **VLibras só carrega quando a pessoa pede** | O intérprete só entra na sala se alguém chamar. | Código de terceiro rodando para todo mundo sem necessidade. A CSP libera só os endereços oficiais do VLibras. | `src/components/Acessibilidade.tsx`, `src/proxy.ts` |

## Como testar (já automatizado)

`npm test` roda 32 testes: preço falso recusado, sem aceite recusado, assinatura válida/inválida/antiga,
aviso repetido (sem segunda mensagem), valor divergente, pagamento recusado, limpeza do texto do WhatsApp, estorno depois de pago, pagamento de teste em produção.
