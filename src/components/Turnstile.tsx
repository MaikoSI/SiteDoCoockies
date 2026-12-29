"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { TURNSTILE_SITE_KEY } from "@/lib/public-keys";

type Props = { nonce?: string; onToken: (token: string | null) => void; resetKey: number };

/** Cloudflare Turnstile: confere que é gente (sem quebra-cabeça na maioria das vezes). */
export function Turnstile({ nonce, onToken, resetKey }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [loaded, setLoaded] = useState(() => typeof window !== "undefined" && !!window.turnstile);

  useEffect(() => {
    if (!loaded || !el.current || !window.turnstile) return;
    if (widget.current) {
      window.turnstile.reset(widget.current);
      onToken(null);
      return;
    }
    widget.current = window.turnstile.render(el.current, {
      sitekey: TURNSTILE_SITE_KEY,
      language: "pt-br",
      theme: "light",
      appearance: "interaction-only",
      callback: (t) => onToken(t),
      "expired-callback": () => onToken(null),
      "error-callback": () => onToken(null),
    });
  }, [loaded, resetKey, onToken]);

  useEffect(
    () => () => {
      if (widget.current) window.turnstile?.remove(widget.current);
      widget.current = null;
    },
    [],
  );

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        nonce={nonce}
        onReady={() => setLoaded(true)}
      />
      <div ref={el} className="mt-4 min-h-0" />
    </>
  );
}
