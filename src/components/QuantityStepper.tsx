"use client";

type Props = {
  value: number;
  min?: number;
  max: number;
  onChange: (v: number) => void;
  label: string;
  size?: "md" | "sm";
};

export function QuantityStepper({ value, min = 1, max, onChange, label, size = "md" }: Props) {
  const btn =
    size === "md"
      ? "h-11 w-11 text-xl"
      : "h-9 w-9 text-lg";
  const clamp = (n: number) => Math.max(min, Math.min(max, Number.isFinite(n) ? Math.floor(n) : min));
  return (
    <div role="group" aria-label={label} className="inline-flex items-stretch rounded-full border-2 border-casca bg-miolo">
      <button
        type="button"
        className={`${btn} rounded-l-full font-bold disabled:opacity-35`}
        onClick={() => onChange(clamp(value - 1))}
        disabled={value <= min}
        aria-label="Diminuir quantidade"
      >
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        aria-label="Quantidade"
        className={`${size === "md" ? "w-12 text-lg" : "w-10 text-base"} border-x-2 border-casca bg-transparent text-center font-semibold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
      />
      <button
        type="button"
        className={`${btn} rounded-r-full font-bold disabled:opacity-35`}
        onClick={() => onChange(clamp(value + 1))}
        disabled={value >= max}
        aria-label="Aumentar quantidade"
      >
        +
      </button>
    </div>
  );
}
