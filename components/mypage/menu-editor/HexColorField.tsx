"use client";

import PreviewColorPicker from "@/components/menu/PreviewColorPicker";

/**
 * Renewal editor colour control (2026-12-03): the site's own HEX-first picker instead of the browser's native colour
 * dialog, whose first format (RGB/HSL/HEX) cannot be set. Submits `name` through a hidden input like the native input did.
 */
export default function HexColorField({ label, accessibleLabel, name, form, value, restoreColor, onChange }: {
  label: string;
  accessibleLabel?: string;
  name?: string;
  form?: string;
  value: string;
  /** Colour the picker's restore action returns to (the value loaded with the form). */
  restoreColor?: string;
  onChange: (value: string) => void;
}) {
  return (
    <span className="am-hex-color">
      {name && <input type="hidden" name={name} form={form} value={value} />}
      <PreviewColorPicker label={label} accessibleLabel={accessibleLabel ?? label} value={value} defaultColor={restoreColor ?? value} savedFallback disabled={false}
        onChange={(next) => onChange(next ?? restoreColor ?? value)} />
      <span className="am-hex-code" aria-hidden="true">{value.toUpperCase()}</span>
    </span>
  );
}
