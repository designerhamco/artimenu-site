"use client";

import { useEffect, useRef, useState } from "react";

import { getTurnstileSiteKey } from "@/lib/turnstile";

/*
 * Turnstile bot check inside an auth form (see lib/turnstile.ts). Rendered explicitly so it also works after a
 * client-side navigation. "interaction-only" keeps it invisible unless Cloudflare needs the person to tick a box.
 * A token can be used once, so the widget asks for a fresh one right after every submit of its form. While nothing
 * is shown the slot takes no room (also no form gap); it opens only when Cloudflare asks for a tick.
 */

type TurnstileApi = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.async = true;
      script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile missing")));
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error("turnstile failed to load"));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

export default function TurnstileField() {
  const siteKey = getTurnstileSiteKey();
  const containerRef = useRef<HTMLDivElement>(null);
  const [interactive, setInteractive] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!siteKey || !container) return;

    let widgetId: string | null = null;
    let cancelled = false;
    let resetTimer: number | undefined;
    const form = container.closest("form");

    // The form data is read during the submit event; ask for a new token only after that.
    const handleSubmit = () => {
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        if (widgetId && window.turnstile) window.turnstile.reset(widgetId);
      }, 1000);
    };

    loadTurnstile()
      .then(api => {
        if (cancelled) return;
        widgetId = api.render(container, {
          sitekey: siteKey,
          language: "ko",
          size: "flexible",
          appearance: "interaction-only",
          "refresh-expired": "auto",
          "before-interactive-callback": () => setInteractive(true),
          "after-interactive-callback": () => setInteractive(false),
        });
        form?.addEventListener("submit", handleSubmit);
      })
      .catch(() => {
        // Without the script there is no token; the server then answers with the CAPTCHA message.
      });

    return () => {
      cancelled = true;
      window.clearTimeout(resetTimer);
      form?.removeEventListener("submit", handleSubmit);
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [siteKey]);

  if (!siteKey) return null;

  return (
    <div
      ref={containerRef}
      data-turnstile=""
      style={interactive ? undefined : { height: 0, margin: 0, overflow: "hidden" }}
    />
  );
}
