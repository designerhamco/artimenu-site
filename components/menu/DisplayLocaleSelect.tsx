"use client";

import { isSupportedLocale, LOCALE_LABELS, type SupportedLocale } from "@/lib/locales";

/** Phone-sized language choice for a scaled Display preview, where the menu's own button is too small to touch. */
export default function DisplayLocaleSelect({ value, locales, disabled, onChange }: {
  value: string; locales: readonly SupportedLocale[]; disabled?: boolean; onChange: (locale: SupportedLocale) => void;
}) {
  if (locales.length < 2) return null;
  return <span className="w-28 flex-none"><select className="site-field" aria-label="메뉴판 언어" data-display-locale-select="" value={value} disabled={disabled}
    onChange={event => { if (isSupportedLocale(event.target.value)) onChange(event.target.value); }}>
    {locales.map(locale => <option key={locale} value={locale}>{LOCALE_LABELS[locale]}</option>)}
  </select></span>;
}
