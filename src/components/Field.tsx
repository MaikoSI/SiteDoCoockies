import type { InputHTMLAttributes, ReactNode } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
};

export const inputClass =
  "mt-1.5 block w-full rounded-md border-2 border-casca/35 bg-miolo px-3.5 py-2.5 text-base text-casca placeholder:text-casca/50 focus:border-faixa focus:outline-none focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-faixa aria-[invalid=true]:border-erro";

/** Campo de texto com label, dica e erro ligados por aria-describedby. */
export function Field({ id, label, error, hint, optional, className = "", ...input }: Props) {
  const hintId = hint ? `${id}-dica` : undefined;
  const errId = error ? `${id}-erro` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="font-medium">
        {label}
        {optional && <span className="font-normal"> (opcional)</span>}
      </label>
      <input
        id={id}
        className={inputClass}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errId].filter(Boolean).join(" ") || undefined}
        {...input}
      />
      {hint && (
        <p id={hintId} className="mt-1 text-sm">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} className="mt-1 text-sm font-medium text-erro">
          {error}
        </p>
      )}
    </div>
  );
}
