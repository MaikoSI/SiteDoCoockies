"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState, type FormEvent } from "react";
import { SIZE_LABELS } from "@/data/products";
import { createOrder, payOrder } from "@/lib/api";
import { cartCount, useCart } from "@/lib/cart-store";
import { NOTES_MAX_CHARS, STORE } from "@/lib/config";
import { formatBRL, maskCep, maskPhone, normalizeCity } from "@/lib/format";
import { priceItems } from "@/lib/pricing";
import { checkoutSchema, maxDeliveryDate, minDeliveryDate, type CheckoutInput } from "@/lib/schemas/checkout";
import { lookupCep } from "@/lib/viacep";
import { CardPayment } from "./CardPayment";
import { Field, inputClass } from "./Field";
import { Turnstile } from "./Turnstile";

type Form = {
  name: string;
  phone: string;
  email: string;
  method: "entrega" | "retirada";
  cep: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  reference: string;
  deliveryDate: string;
  notes: string;
  payment: "" | "pix" | "cartao";
  consent: boolean;
};

const empty: Form = {
  name: "",
  phone: "",
  email: "",
  method: "entrega",
  cep: "",
  street: "",
  number: "",
  complement: "",
  neighborhood: "",
  city: "",
  state: "",
  reference: "",
  deliveryDate: "",
  notes: "",
  payment: "",
  consent: false,
};

/** Caminho do erro no Zod -> id do campo no HTML. */
const fieldId = (path: string) => `campo-${path.replace(/\./g, "-")}`;

type CepState = { kind: "idle" | "buscando" | "ok" | "erro" | "fora"; msg?: string };

export function CheckoutForm({ nonce }: { nonce?: string }) {
  const router = useRouter();
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  const onToken = useCallback((t: string | null) => setTurnstileToken(t), []);
  const [cardStep, setCardStep] = useState<{ orderId: string; code: string; totalCents: number; email: string } | null>(null);
  const { items, hydrated, clear } = useCart();
  const [f, setF] = useState<Form>(empty);
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [cep, setCep] = useState<CepState>({ kind: "idle" });
  const cepAbort = useRef<AbortController | null>(null);
  const errorBox = useRef<HTMLDivElement>(null);

  const { lines, subtotalCents } = priceItems(items);
  const count = cartCount(items);
  const deliveryCents = f.method === "retirada" ? 0 : STORE.deliveryFeeCents;

  function toInput(form: Form): CheckoutInput {
    return {
      customer: { name: form.name, phone: form.phone, email: form.email.trim() },
      delivery:
        form.method === "entrega"
          ? {
              method: "entrega",
              address: {
                cep: form.cep,
                street: form.street,
                number: form.number,
                complement: form.complement,
                neighborhood: form.neighborhood,
                city: form.city,
                state: form.state,
                reference: form.reference,
              },
            }
          : { method: "retirada" },
      deliveryDate: form.deliveryDate,
      notes: form.notes,
      payment: form.payment as "pix" | "cartao",
      consent: form.consent as true,
      items,
    };
  }

  function validate(form: Form) {
    const r = checkoutSchema.safeParse(toInput(form));
    if (r.success) return { ok: true as const, errs: {} };
    const errs: Record<string, string> = {};
    for (const issue of r.error.issues) {
      const key = issue.path.join(".");
      if (!errs[key]) errs[key] = issue.message;
    }
    return { ok: false as const, errs };
  }

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setF((prev) => ({ ...prev, [key]: value }));
  }

  async function onCepChange(raw: string) {
    const masked = maskCep(raw);
    set("cep", masked);
    cepAbort.current?.abort();
    if (masked.replace(/\D/g, "").length !== 8) {
      setCep({ kind: "idle" });
      return;
    }
    const ctrl = new AbortController();
    cepAbort.current = ctrl;
    setCep({ kind: "buscando", msg: "Buscando endereço…" });
    try {
      const r = await lookupCep(masked, ctrl.signal);
      if (!r.ok) {
        setCep({
          kind: "erro",
          msg:
            r.reason === "nao-encontrado"
              ? "Não achamos esse CEP. Confere os números ou preenche o endereço à mão."
              : "Não deu pra buscar o CEP agora. Preenche o endereço à mão, sem problema.",
        });
        return;
      }
      setF((prev) => ({
        ...prev,
        street: r.street || prev.street,
        neighborhood: r.neighborhood || prev.neighborhood,
        city: r.city,
        state: r.state,
      }));
      if (normalizeCity(r.city) !== normalizeCity(STORE.cityForCepCheck)) {
        setCep({
          kind: "fora",
          msg: `Esse CEP é de ${r.city}/${r.state}. Por enquanto a gente só entrega em ${STORE.city}, mas você pode escolher retirada.`,
        });
      } else {
        setCep({
          kind: "ok",
          msg: r.street ? "Endereço encontrado. Confere e completa o número." : "CEP da cidade. Digita a rua e o bairro.",
        });
      }
    } catch {
      // abortado por uma nova digitação: ignora
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    setFormError(null);
    const v = validate(f);
    if (!v.ok) {
      const first = Object.keys(v.errs)[0];
      const el = document.getElementById(fieldId(first));
      if (el) el.focus();
      else errorBox.current?.focus();
      return;
    }
    if (!turnstileToken) {
      setFormError("Só um instante: estamos confirmando que você não é um robô. Tenta de novo em alguns segundos.");
      errorBox.current?.focus();
      return;
    }
    setSending(true);
    try {
      const res = await createOrder({ ...toInput(f), turnstileToken });
      // O token do Turnstile vale uma vez só: pede um novo para a próxima tentativa.
      setTurnstileReset((n) => n + 1);
      if (!res.ok) {
        setFormError(res.error);
        errorBox.current?.focus();
        return;
      }
      if (f.payment === "cartao") {
        setCardStep({ orderId: res.orderId, code: res.code, totalCents: res.totalCents, email: f.email.trim() });
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const paid = await payOrder(res.orderId, { method: "pix" });
      if (!paid.ok) {
        setFormError(paid.error);
        errorBox.current?.focus();
        return;
      }
      clear();
      router.push(`/pedido/${res.orderId}`);
    } catch {
      setFormError("Não conseguimos enviar o pedido. Confere sua internet e tenta de novo.");
      errorBox.current?.focus();
    } finally {
      setSending(false);
    }
  }

  async function onCardSubmit(data: MpCardFormData) {
    if (!cardStep) return;
    const res = await payOrder(cardStep.orderId, {
      method: "cartao",
      token: data.token,
      paymentMethodId: data.payment_method_id,
      issuerId: data.issuer_id != null ? String(data.issuer_id) : undefined,
      installments: 1,
      payer: {
        email: data.payer.email,
        identification: {
          type: data.payer.identification.type === "CNPJ" ? "CNPJ" : "CPF",
          number: data.payer.identification.number.replace(/\D/g, ""),
        },
      },
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    // Recusado: a sacola fica, pra tentar de novo. Aprovado ou em análise: limpa.
    if (res.view && res.view.status !== "recusado") clear();
    router.push(`/pedido/${cardStep.orderId}`);
  }

  if (cardStep) {
    return (
      <section aria-labelledby="titulo-cartao" className="mx-auto max-w-xl">
        <h2 id="titulo-cartao" className="font-display text-3xl font-extrabold">
          Pagamento com cartão
        </h2>
        <p className="mt-2">
          Pedido {cardStep.code}, total de <strong>{formatBRL(cardStep.totalCents)}</strong>. Os dados do cartão são digitados no
          ambiente seguro do Mercado Pago: a gente não vê nem guarda o número.
        </p>
        {formError && (
          <p role="alert" className="mt-4 rounded-md border-2 border-erro bg-miolo p-4 font-medium text-erro">
            {formError}
          </p>
        )}
        <div className="mt-6">
          <CardPayment nonce={nonce} amountCents={cardStep.totalCents} email={cardStep.email} onSubmit={onCardSubmit} />
        </div>
        <button
          type="button"
          onClick={() => {
            setCardStep(null);
            setFormError(null);
          }}
          className="mt-6 text-sm underline underline-offset-4 hover:text-faixa"
        >
          Voltar e revisar o pedido
        </button>
      </section>
    );
  }

  if (hydrated && lines.length === 0) {
    return (
      <div className="py-10">
        <p className="font-display text-3xl font-extrabold">Sua sacola está vazia.</p>
        <p className="mt-2">Escolhe os cookies primeiro e volta aqui pra fechar o pedido.</p>
        <Link href="/cardapio" className="mt-6 inline-block rounded-full bg-faixa px-6 py-3 font-semibold text-miolo hover:bg-faixa-escura">
          Ver o cardápio
        </Link>
      </div>
    );
  }

  // "Agora" só no navegador: no servidor a página é pré-renderizada sem data (hydrated = false).
  const dates = hydrated ? { min: minDeliveryDate(), max: maxDeliveryDate() } : null;
  // Erros derivados do estado: só aparecem depois da primeira tentativa de envio.
  const errors: Record<string, string> = tried ? validate(f).errs : {};
  const err = (path: string): string | undefined => errors[path];
  const errCount = Object.keys(errors).length;
  const legend = "font-display text-2xl font-extrabold";

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-12 lg:grid-cols-[1fr_380px] lg:items-start">
      <div className="space-y-12">
        <div ref={errorBox} tabIndex={-1} aria-live="assertive" className="outline-none empty:hidden">
          {formError && <p className="rounded-md border-2 border-erro bg-miolo p-4 font-medium text-erro">{formError}</p>}
          {!formError && tried && errCount > 0 && (
            <p className="rounded-md border-2 border-erro bg-miolo p-4 font-medium text-erro">
              {errCount === 1 ? "Falta ajustar 1 campo." : `Faltam ajustar ${errCount} campos.`} Está marcado em vermelho logo abaixo de cada um.
            </p>
          )}
          {err("items") && <p className="mt-2 font-medium text-erro">{err("items")}</p>}
        </div>

        <fieldset className="space-y-5">
          <legend className={legend}>Seus dados</legend>
          <Field
            id={fieldId("customer.name")}
            label="Nome"
            autoComplete="name"
            maxLength={80}
            value={f.name}
            onChange={(e) => set("name", e.target.value)}
            error={err("customer.name")}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              id={fieldId("customer.phone")}
              label="WhatsApp"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="(17) 99999-9999"
              maxLength={16}
              value={f.phone}
              onChange={(e) => set("phone", maskPhone(e.target.value))}
              hint="É por ele que a gente avisa quando sair pra entrega."
              error={err("customer.phone")}
            />
            <Field
              id={fieldId("customer.email")}
              label="E-mail"
              type="email"
              autoComplete="email"
              maxLength={120}
              value={f.email}
              onChange={(e) => set("email", e.target.value)}
              hint="Pra mandar o comprovante do pedido."
              error={err("customer.email")}
            />
          </div>
        </fieldset>

        <fieldset className="space-y-5">
          <legend className={legend}>Entrega ou retirada</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["entrega", "Entrega", `Em qualquer bairro de ${STORE.city}.`],
                ["retirada", "Retirada", "Você busca com a gente, sem taxa."],
              ] as const
            ).map(([value, title, desc]) => (
              <label
                key={value}
                className="cursor-pointer rounded-md border-2 border-casca/35 bg-miolo p-4 has-[:checked]:border-faixa has-[:checked]:shadow-[inset_0_0_0_1px_var(--faixa)] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-faixa"
              >
                <span className="flex items-center gap-2 font-semibold">
                  <input
                    type="radio"
                    name="metodo"
                    value={value}
                    checked={f.method === value}
                    onChange={() => set("method", value)}
                    aria-label={title}
                    aria-describedby={`desc-${value}`}
                    className="h-4 w-4 accent-[var(--faixa)]"
                  />
                  {title}
                </span>
                <span id={`desc-${value}`} className="mt-1 block pl-6 text-sm">{desc}</span>
              </label>
            ))}
          </div>

          {f.method === "entrega" ? (
            <div className="grid gap-5 sm:grid-cols-6">
              <Field
                id={fieldId("delivery.address.cep")}
                className="sm:col-span-2"
                label="CEP"
                inputMode="numeric"
                autoComplete="postal-code"
                placeholder="00000-000"
                maxLength={9}
                value={f.cep}
                onChange={(e) => onCepChange(e.target.value)}
                error={err("delivery.address.cep")}
              />
              <p
                className={`text-sm sm:col-span-4 sm:self-end sm:pb-3 ${cep.kind === "fora" || cep.kind === "erro" ? "font-medium text-erro" : ""}`}
                role="status"
                aria-live="polite"
              >
                {cep.msg ?? "Digita o CEP que a gente preenche o resto."}
              </p>
              <Field
                id={fieldId("delivery.address.street")}
                className="sm:col-span-4"
                label="Rua"
                autoComplete="address-line1"
                maxLength={120}
                value={f.street}
                onChange={(e) => set("street", e.target.value)}
                error={err("delivery.address.street")}
              />
              <Field
                id={fieldId("delivery.address.number")}
                className="sm:col-span-2"
                label="Número"
                inputMode="text"
                maxLength={10}
                value={f.number}
                onChange={(e) => set("number", e.target.value)}
                error={err("delivery.address.number")}
              />
              <Field
                id={fieldId("delivery.address.complement")}
                className="sm:col-span-3"
                label="Complemento"
                optional
                autoComplete="address-line2"
                maxLength={60}
                placeholder="Casa 2, fundos"
                value={f.complement}
                onChange={(e) => set("complement", e.target.value)}
                error={err("delivery.address.complement")}
              />
              <Field
                id={fieldId("delivery.address.neighborhood")}
                className="sm:col-span-3"
                label="Bairro"
                maxLength={80}
                value={f.neighborhood}
                onChange={(e) => set("neighborhood", e.target.value)}
                error={err("delivery.address.neighborhood")}
              />
              <Field
                id={fieldId("delivery.address.city")}
                className="sm:col-span-4"
                label="Cidade"
                autoComplete="address-level2"
                maxLength={80}
                value={f.city}
                onChange={(e) => set("city", e.target.value)}
                error={err("delivery.address.city")}
              />
              <Field
                id={fieldId("delivery.address.state")}
                className="sm:col-span-2"
                label="UF"
                autoComplete="address-level1"
                maxLength={2}
                value={f.state}
                onChange={(e) => set("state", e.target.value.toUpperCase())}
                error={err("delivery.address.state")}
              />
              <Field
                id={fieldId("delivery.address.reference")}
                className="sm:col-span-6"
                label="Ponto de referência"
                optional
                maxLength={120}
                placeholder="Perto da praça, portão verde"
                value={f.reference}
                onChange={(e) => set("reference", e.target.value)}
                error={err("delivery.address.reference")}
              />
            </div>
          ) : (
            <p className="rounded-md bg-miolo p-4">{STORE.pickupInfo}</p>
          )}

          <Field
            id={fieldId("deliveryDate")}
            className="max-w-xs"
            label={f.method === "entrega" ? "Dia da entrega" : "Dia da retirada"}
            type="date"
            min={dates?.min}
            max={dates?.max}
            value={f.deliveryDate}
            onChange={(e) => set("deliveryDate", e.target.value)}
            hint={`A partir de amanhã: a gente precisa de ${STORE.leadTimeHours}h pra assar o seu.`}
            error={err("deliveryDate")}
          />
        </fieldset>

        <div>
          <label htmlFor={fieldId("notes")} className={legend}>
            Algum recado?
          </label>
          <p id="notas-dica" className="mt-1 text-sm">
            Opcional. Ex.: é presente, não tocar a campainha, tirar a Nutella de um deles.
          </p>
          <textarea
            id={fieldId("notes")}
            rows={3}
            maxLength={NOTES_MAX_CHARS}
            value={f.notes}
            onChange={(e) => set("notes", e.target.value)}
            aria-describedby={`notas-dica notas-contador${err("notes") ? ` ${fieldId("notes")}-erro` : ""}`}
            aria-invalid={err("notes") ? true : undefined}
            className={inputClass}
          />
          <p id="notas-contador" className="mt-1 text-right text-sm">
            {f.notes.length}/{NOTES_MAX_CHARS}
          </p>
          {err("notes") && (
            <p id={`${fieldId("notes")}-erro`} className="text-sm font-medium text-erro">
              {err("notes")}
            </p>
          )}
        </div>

        <fieldset aria-describedby={err("payment") ? `${fieldId("payment")}-erro` : undefined}>
          <legend className={legend}>Pagamento</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(
              [
                ["pix", "Pix", "O código copia e cola aparece na próxima tela. O pedido confirma assim que o pagamento cair."],
                ["cartao", "Cartão de crédito", "Você digita os dados na tela segura do pagamento. A gente nunca vê o número do seu cartão."],
              ] as const
            ).map(([value, title, desc], i) => (
              <label
                key={value}
                className="cursor-pointer rounded-md border-2 border-casca/35 bg-miolo p-4 has-[:checked]:border-faixa has-[:checked]:shadow-[inset_0_0_0_1px_var(--faixa)] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-faixa"
              >
                <span className="flex items-center gap-2 font-semibold">
                  <input
                    id={i === 0 ? fieldId("payment") : undefined}
                    type="radio"
                    name="pagamento"
                    value={value}
                    checked={f.payment === value}
                    onChange={() => set("payment", value)}
                    aria-label={title}
                    aria-describedby={`desc-${value}`}
                    className="h-4 w-4 accent-[var(--faixa)]"
                  />
                  {title}
                </span>
                <span id={`desc-${value}`} className="mt-1 block pl-6 text-sm">{desc}</span>
              </label>
            ))}
          </div>
          {err("payment") && (
            <p id={`${fieldId("payment")}-erro`} className="mt-2 text-sm font-medium text-erro">
              {err("payment")}
            </p>
          )}
        </fieldset>
      </div>

      {/* Resumo + consentimento + botão */}
      <aside aria-labelledby="titulo-resumo" className="rounded-md border-2 border-casca bg-miolo p-5 lg:sticky lg:top-4">
        <h2 id="titulo-resumo" className="font-display text-2xl font-extrabold">
          Seu pedido
        </h2>
        <ul className="mt-4 divide-y divide-casca/15">
          {!hydrated && <li className="py-2.5">Carregando sua sacola…</li>}
          {lines.map(({ item, product, lineCents }) => (
            <li key={`${item.productId}-${item.size}`} className="flex justify-between gap-3 py-2.5">
              <span>
                {item.quantity}× {product.name}
                {product.sizes.length > 1 && <span className="text-sm"> ({SIZE_LABELS[item.size]})</span>}
              </span>
              <span className="font-medium">{formatBRL(lineCents)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1.5 border-t-2 border-casca pt-3">
          <div className="flex justify-between">
            <dt>Subtotal ({count} {count === 1 ? "cookie" : "cookies"})</dt>
            <dd>{formatBRL(subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{f.method === "retirada" ? "Retirada" : "Entrega"}</dt>
            <dd>{deliveryCents === null ? "a combinar" : deliveryCents === 0 ? "grátis" : formatBRL(deliveryCents)}</dd>
          </div>
          <div className="flex items-baseline justify-between pt-2">
            <dt className="font-semibold">Total estimado</dt>
            <dd className="font-display text-2xl font-extrabold">{formatBRL(subtotalCents + (deliveryCents ?? 0))}</dd>
          </div>
        </dl>
        <p className="mt-1 text-sm">O valor final é confirmado pelo sistema na hora do pagamento.</p>

        <div className="mt-5">
          <label htmlFor={fieldId("consent")} className="flex cursor-pointer gap-3">
            <input
              id={fieldId("consent")}
              type="checkbox"
              checked={f.consent}
              onChange={(e) => set("consent", e.target.checked)}
              aria-describedby={err("consent") ? `${fieldId("consent")}-erro` : undefined}
              className="mt-1 h-5 w-5 shrink-0 accent-[var(--faixa)]"
            />
            <span className="text-sm">
              Li e aceito os{" "}
              <Link href="/termos" target="_blank" className="font-medium underline underline-offset-2">
                Termos de Uso
              </Link>{" "}
              e a{" "}
              <Link href="/privacidade" target="_blank" className="font-medium underline underline-offset-2">
                Política de Privacidade
              </Link>
              .<span className="sr-only"> Os links abrem em nova aba.</span>
            </span>
          </label>
          {err("consent") && (
            <p id={`${fieldId("consent")}-erro`} className="mt-1 text-sm font-medium text-erro">
              {err("consent")}
            </p>
          )}
        </div>

        <Turnstile nonce={nonce} onToken={onToken} resetKey={turnstileReset} />

        <button
          type="submit"
          disabled={!f.consent || sending || !hydrated}
          aria-disabled={!f.consent || sending || !hydrated}
          className="mt-5 w-full rounded-full bg-faixa px-6 py-3.5 text-lg font-semibold text-miolo transition-transform hover:bg-faixa-escura active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-casca/30 disabled:text-casca"
        >
          {sending ? "Enviando pedido…" : f.payment === "cartao" ? "Continuar para o cartão" : f.payment === "pix" ? "Gerar Pix" : "Pagar"}
        </button>
        {!f.consent && <p className="mt-2 text-center text-sm">Marque o aceite acima para liberar o pagamento.</p>}
      </aside>
    </form>
  );
}
