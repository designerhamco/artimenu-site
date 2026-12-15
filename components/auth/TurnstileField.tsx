"use client";

import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";

import { getTurnstileSiteKey } from "@/lib/turnstile";

/*
 * Turnstile bot check inside an auth form (see lib/turnstile.ts). Rendered explicitly so it also works after a
 * client-side navigation. "interaction-only" keeps it invisible unless Cloudflare needs the person to tick a box.
 * A token can be used once, so the widget asks for a fresh one right after every submit of its form. While nothing
 * is shown the slot takes no room (also no form gap); it opens only when Cloudflare asks for a tick.
 * A submit pressed before the token exists is held and sent by itself when the token arrives (2026-12-14).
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

/** How long a held submit waits for Cloudflare before the person is told to reload. */
const WAIT_LIMIT_MS = 20000;

/** `siteKey` is for checks with Cloudflare's test keys; forms leave it out and use the configured key. */
export default function TurnstileField({ siteKey: siteKeyProp }: { siteKey?: string } = {}) {
  const siteKey = siteKeyProp ?? getTurnstileSiteKey();
  const containerRef = useRef<HTMLDivElement>(null);
  const [interactive, setInteractive] = useState(false);
  // "waiting": the person pressed submit before the check finished; the form is sent by itself once the token arrives.
  const [hold, setHold] = useState<"idle" | "waiting" | "slow">("idle");

  // Start fetching Cloudflare's script with the page instead of after hydration.
  if (siteKey) preload(SCRIPT_SRC, { as: "script" });

  useEffect(() => {
    const container = containerRef.current;
    if (!siteKey || !container) return;

    let widgetId: string | null = null;
    let cancelled = false;
    let resetTimer: number | undefined;
    let waitTimer: number | undefined;
    let token = "";
    let sentAt = -Infinity;
    let unavailable = false; // script blocked or widget error: let the form go, the server answers with the CAPTCHA message
    let held: { submitter: HTMLElement | null } | null = null;
    const form = container.closest("form");

    const release = () => {
      if (!held || !form) return;
      const { submitter } = held;
      held = null;
      window.clearTimeout(waitTimer);
      setHold("idle");
      form.requestSubmit(submitter instanceof HTMLButtonElement || submitter instanceof HTMLInputElement ? submitter : undefined);
    };

    /*
     * The check takes a moment (script, then Cloudflare's own test), and people with a saved password press the
     * button sooner than that. A submit without a token always failed with "보안 확인이 끝나지 않았어요", so hold
     * it here and send the form as soon as the token arrives. Capture phase + stopPropagation keeps React's form
     * action from running for the held submit.
     */
    const handleSubmit = (event: SubmitEvent) => {
      if (!token && !unavailable) {
        event.preventDefault();
        event.stopPropagation();
        // A second press right after a send (double click) is dropped, not queued as another send.
        if (performance.now() - sentAt < 1000) return;
        held = { submitter: event.submitter };
        setHold("waiting");
        window.clearTimeout(waitTimer);
        waitTimer = window.setTimeout(() => {
          if (held) { held = null; setHold("slow"); }
        }, WAIT_LIMIT_MS);
        return;
      }
      // The form data is read during the submit event; a token works once, so ask for a new one only after that.
      token = ""; // spent: the hidden field still carries it for this send
      sentAt = performance.now();
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        if (widgetId && window.turnstile) window.turnstile.reset(widgetId);
      }, 1000);
    };
    form?.addEventListener("submit", handleSubmit, true);

    loadTurnstile()
      .then(api => {
        if (cancelled) return;
        widgetId = api.render(container, {
          sitekey: siteKey,
          language: "ko",
          size: "flexible",
          appearance: "interaction-only",
          "refresh-expired": "auto",
          callback: (value: string) => { token = value; release(); },
          "expired-callback": () => { token = ""; },
          "error-callback": () => { token = ""; unavailable = true; release(); },
          "before-interactive-callback": () => setInteractive(true),
          "after-interactive-callback": () => setInteractive(false),
        });
      })
      .catch(() => {
        // Without the script there is no token; the server then answers with the CAPTCHA message.
        unavailable = true;
        release();
      });

    return () => {
      cancelled = true;
      window.clearTimeout(resetTimer);
      window.clearTimeout(waitTimer);
      form?.removeEventListener("submit", handleSubmit, true);
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [siteKey]);

  if (!siteKey) return null;

  return (
    <>
      <div
        ref={containerRef}
        data-turnstile=""
        style={interactive ? undefined : { height: 0, margin: 0, overflow: "hidden" }}
      />
      {hold === "idle" ? null : (
        <p role="status" data-turnstile-hold={hold} className="type-body-sm font-medium text-zinc-500">
          {hold === "slow"
            ? "보안 확인이 늦어지고 있어요. 새로고침한 뒤 다시 시도해 주세요."
            : interactive
              ? "위의 보안 확인을 눌러 주세요. 확인되면 바로 넘어가요."
              : "보안 확인 중이에요. 끝나면 바로 넘어가요."}
        </p>
      )}
    </>
  );
}
