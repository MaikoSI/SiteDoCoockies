# Colocar a Pato Cookie no ar (passo a passo)

Ordem recomendada: **banco → Mercado Pago (teste) → Cloudflare/Upstash/Resend → Vercel → WhatsApp → teste completo → trocar para credenciais de produção**.

Regra de ouro: **nenhum valor secreto vai para o código ou para o git**. Tudo fica em
Vercel > Project > Settings > Environment Variables. O arquivo `.env.example` lista só os nomes.

---

## 1. Banco de dados (Neon Postgres)

1. Crie conta em neon.tech, projeto na região **São Paulo (sa-east-1)** se disponível.
2. No SQL Editor, rode `db/migrations/0001_init.sql` (cria as tabelas).
3. Rode `db/migrations/0002_app_role.sql` (cria o usuário `patocookie_app` **sem senha**, então ele ainda não entra).
   Depois rode, no próprio SQL Editor, `ALTER ROLE patocookie_app WITH PASSWORD '<senha gerada na hora, 32+ caracteres>';`
   sem salvar essa linha em arquivo nenhum. Esse usuário `patocookie_app` só pode ler, inserir e atualizar pedidos. Não pode apagar tabela nem criar nada.
4. `DATABASE_URL` = string de conexão do **pooler** usando o usuário `patocookie_app`, com `?sslmode=require` no final.
   Nunca use o usuário dono (`neondb_owner`) no site.
5. Backups: no Neon, confira "Point-in-time restore" / histórico (no plano grátis guarda poucos dias).
   Ative o maior período que o plano permitir.

## 2. Mercado Pago

1. mercadopago.com.br/developers > **Suas integrações** > Criar aplicação ("Pagamentos online", Checkout Bricks).
2. **Credenciais de teste** (para desenvolvimento e Preview da Vercel):
   - `NEXT_PUBLIC_MP_PUBLIC_KEY` = Public Key de teste (é pública por natureza: só gera token de cartão).
   - `MP_ACCESS_TOKEN` = Access Token de teste (**SECRETO**).
3. **Webhooks** (Suas integrações > sua aplicação > Webhooks):
   - URL de produção: `https://SEU-DOMINIO/api/webhooks/mercadopago`
   - Evento: **Pagamentos** (payment). Só esse.
   - Clique em "Gerar assinatura secreta": copie para `MP_WEBHOOK_SECRET` (**SECRETO**).
   - Use "Simular notificação" para conferir: o site responde 401 se a assinatura estiver errada (bom sinal)
     e 200 quando está certa.
4. **Credenciais de produção** só na variável do ambiente **Production** da Vercel, depois de testar tudo.
   Para liberar produção o Mercado Pago pede dados do negócio (CNPJ/CPF, site no ar, termos).
5. Pix em produção exige **chave Pix cadastrada** na conta Mercado Pago da dona.

Cartões de teste (titular `APRO` = aprovado, `OTHE` = recusado, CPF `12345678909`):
Mastercard `5480 8328 0103 3311`, CVV 123, validade 11/30.

## 3. Cloudflare Turnstile (anti-robô)

1. dash.cloudflare.com > Turnstile > Add widget. Domínios: seu domínio (e `localhost` só se quiser testar local).
2. Modo: **Managed**.
3. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = Site Key (pública). `TURNSTILE_SECRET_KEY` = Secret Key (**SECRETO**).

## 4. Upstash Redis (limite de tentativas)

1. console.upstash.com > Create Database (região São Paulo ou mais próxima, plano grátis).
2. `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` (**SECRETO**).

## 5. Resend (e-mail de alerta se o WhatsApp falhar)

1. resend.com > verifique um domínio (o da loja) ou use o remetente de teste deles no começo.
2. `RESEND_API_KEY` (**SECRETO**), `ALERT_EMAIL_FROM` (ex.: `Pato Cookie <avisos@seudominio.com.br>`),
   `OWNER_EMAIL` (e-mail da dona).

## 6. WhatsApp Cloud API (Meta), o aviso de pedido pago

Usamos **só a API oficial da Meta**. Nada de Z-API não-oficial, Baileys, whatsapp-web.js: risco de banir o número e vazar dados.

### 6.1 Que número vai mandar a mensagem?
- O número que **envia** precisa ficar registrado na Cloud API e **não pode estar ao mesmo tempo no app WhatsApp
  normal/Business** do celular (a "coexistência" só existe via parceiros oficiais).
- **Decisão: chip novo só para o site enviar.** A dona continua com o WhatsApp dela como está e só **recebe**
  as mensagens nele. Esse chip precisa receber SMS/ligação uma vez para o código de verificação.
- Se quiser usar o número atual da dona como remetente: seria preciso apagar a conta dele do app (perde
  as conversas no aparelho) ou contratar um parceiro com coexistência. Não recomendado.

### 6.2 Criar app e número
1. business.facebook.com: crie/abra o **Portfólio empresarial** da Pato Cookie (verificação do negócio ajuda a aumentar limites).
2. developers.facebook.com > Meus apps > Criar app > tipo **Empresa** > adicione o produto **WhatsApp**.
3. Em WhatsApp > Configuração da API: aparece um número de teste. Para teste, cadastre o celular da dona como
   destinatário e já dá para testar.
4. Para produção: **Adicionar número de telefone** (o chip novo), nome de exibição "Pato Cookie", verifique por SMS.
5. Anote o **Phone number ID** → `WHATSAPP_PHONE_NUMBER_ID`.
6. Registrar o número (uma vez), com um PIN de 6 dígitos que vocês escolhem (guarde no gerenciador de senhas):
   `POST https://graph.facebook.com/v27.0/<PHONE_NUMBER_ID>/register` com
   `{"messaging_product":"whatsapp","pin":"123456"}` (pode fazer pelo Graph API Explorer).

### 6.3 Modelo de mensagem (template), categoria **Utilidade**
WhatsApp Manager > Modelos de mensagem > Criar:
- Nome: `novo_pedido` · Categoria: **Utility** · Idioma: **Portuguese (BR)** · Tipo de variável: **Nome (named)**
- Corpo (copie exatamente, os nomes das variáveis precisam bater com o código):

```
Pedido pago {{pedido}}
Cliente: {{cliente}} ({{telefone}})
{{entrega}}
Itens: {{itens}}
Total: {{total}} via {{pagamento}}
Recado: {{observacoes}}
Pago em: {{pago_em}}
```

Exemplos para a Meta aprovar: pedido `PC-1A2B3C4D`, cliente `Maria Silva`, telefone `(17) 99999-8888`,
entrega `Entrega dia 30/12/2026: Rua 5, 123, Centro, Palmeira D'Oeste/SP, CEP 15724-012`,
itens `3x Nutella (Tradicional) R$ 45,00`, total `R$ 45,00`, pagamento `Pix`, observacoes `Sem observações`,
pago_em `29/12/2026 15:05`.
A aprovação leva de minutos a 24h. `WHATSAPP_TEMPLATE_NAME=novo_pedido`, `WHATSAPP_TEMPLATE_LANG=pt_BR`.

### 6.4 Token permanente (System User)
1. Configurações do negócio > Usuários > **Usuários do sistema** > Adicionar (função **Admin** só se necessário; prefira Funcionário).
2. Atribua o app e a conta do WhatsApp (WABA) a esse usuário com controle total.
3. **Gerar token**: escolha o app, validade **Nunca** (se a opção não aparecer, use a maior e anote no calendário
   a data de renovar), permissões `whatsapp_business_messaging` e `whatsapp_business_management`.
4. `WHATSAPP_TOKEN` = esse token (**SECRETO**). Não use o token temporário de 24h da tela de teste.
5. `OWNER_WHATSAPP_NUMBER` = celular da dona só com dígitos, com 55 + DDD: ex. `5517999998888`.

Custos: a Meta cobra por mensagem de template (utilidade é das mais baratas). Confira a tabela em BRL no painel.

## 7. Vercel

1. vercel.com > Add New Project > importe o repositório do GitHub.
2. Environment Variables: cadastre **todas** as do `.env.example`:
   - **Production**: credenciais de PRODUÇÃO do Mercado Pago e reais de todo o resto.
   - **Preview**: credenciais de TESTE do Mercado Pago e **outro banco** (branch do Neon). Atenção: no Preview
     as proteções ficam todas ligadas como em produção, então ele também exige Turnstile, Upstash, WhatsApp
     (pode ser o número de teste da Meta) e Resend. Se faltar algo, as rotas respondem 503 (falha fechada).
   - Produção só aceita pagamento com `live_mode=true`: pagamento de sandbox nunca vira "pago" na loja real.
   - `SITE_URL` = `https://seudominio.com.br` (sem barra no final).
   - `CRON_SECRET` = texto aleatório de 32+ caracteres (a Vercel envia ele nos crons automaticamente).
3. Marque como **Sensitive** todas as secretas (a Vercel não mostra o valor depois).
4. Domínio: Settings > Domains > adicione o domínio e siga o DNS indicado. HTTPS é automático.
   Depois de tudo estável, dá para cadastrar o domínio em hstspreload.org (o site já manda o cabeçalho certo).
5. Crons (`vercel.json`): reconcilia/reenvia avisos 1x por dia (12h UTC) e anonimiza dados antigos 1x por dia.
   No plano grátis (Hobby) a Vercel só permite **1 vez por dia**; por isso o site também confere o pagamento
   quando o cliente está na tela do pedido e tenta o WhatsApp 3 vezes na hora, com e-mail de reserva.

## 8. Teste completo (com credenciais de TESTE)

1. Pedido com Pix: a tela mostra QR e copia-e-cola. No sandbox do MP, aprove o pagamento de teste
   (ou use a conta de comprador de teste). A tela muda sozinha para "Pedido confirmado" e chega o WhatsApp.
2. Pedido com cartão `APRO`: vai direto para confirmado + WhatsApp.
3. Cartão `OTHE`: tela "O pagamento não passou", sem WhatsApp.
4. No painel do MP, "Simular notificação" com assinatura errada → no log da Vercel aparece `seguranca.webhook_assinatura_invalida`.

## 9. Checklist final antes de abrir para clientes

- [ ] `npm run build`, `npm run lint`, `npm test`, `npm audit` sem erro
- [ ] Todas as variáveis da Production cadastradas; nenhuma `NEXT_PUBLIC_` com segredo
- [ ] MP em credenciais de **produção** só no ambiente Production
- [ ] Webhook do MP apontando para o domínio final, com a assinatura secreta de produção
- [ ] Template `novo_pedido` **aprovado**, token permanente, teste real chegou no celular da dona
- [ ] Banco usando o usuário `patocookie_app` (não o dono), com `sslmode=require`
- [ ] Páginas legais revisadas por advogado (tirar o aviso `REVISAR COM ADVOGADO`), CNPJ e e-mail de privacidade preenchidos
- [ ] Trocar fotos `TROCAR_POR_FOTO_REAL`, @ do Instagram, `siteUrl` em `src/lib/config.ts`
- [ ] Taxa de entrega definida (`deliveryFeeCents`) se houver
- [ ] Ativar 2FA em: GitHub, Vercel, Mercado Pago, Meta Business, Neon, Cloudflare, Upstash, Resend
