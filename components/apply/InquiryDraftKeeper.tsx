"use client";

import { useEffect, useRef } from "react";

const CUSTOM_STORAGE_KEY = "artimenu:custom-inquiry-draft";

/**
 * Anyone can read and fill in the custom inquiry; sending needs an account. When a visitor who is not signed in presses send,
 * the answers stay in this tab (sessionStorage) and come back after signing in. The copy is deleted once a signed-in form has it.
 */
export default function InquiryDraftKeeper({ signedIn, storageKey: STORAGE_KEY = CUSTOM_STORAGE_KEY }: { signedIn: boolean; /** Each inquiry form keeps its own draft. */ storageKey?: string }) {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const form = marker.current?.closest("form");
    if (!form) return;
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const values = new Map<string, string[]>();
        for (const [name, value] of JSON.parse(saved) as [string, string][]) values.set(name, [...(values.get(name) ?? []), value]);
        for (const field of form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input:not([type=hidden]), select, textarea")) {
          const value = values.get(field.name);
          if (!value) continue;
          if (field instanceof HTMLInputElement && field.type === "checkbox") field.checked = value.includes(field.value);
          else field.value = value[0];
        }
        if (signedIn) sessionStorage.removeItem(STORAGE_KEY);
      }
    } catch { /* A blocked or broken browser storage only means an empty form. */ }
    if (signedIn) return;
    const save = () => {
      try {
        const entries = [...new FormData(form)].filter(([name, value]) => typeof value === "string" && !name.startsWith("$"));
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
      } catch { /* see above */ }
    };
    form.addEventListener("submit", save);
    return () => form.removeEventListener("submit", save);
  }, [signedIn, STORAGE_KEY]);

  return <span ref={marker} hidden />;
}
