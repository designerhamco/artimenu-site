"use client";

import { useId, useState, type ReactNode } from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { Switch } from "@/app/components/ui/switch";

type SwitchFieldProps = {
  name: string;
  label: ReactNode;
  defaultChecked?: boolean;
  description?: ReactNode;
  compact?: boolean;
  disabled?: boolean;
  form?: string;
  onText?: string;
  offText?: string;
  canTurnOn?: boolean;
  blockedMessage?: ReactNode;
  onCheckedChange?: (checked: boolean) => void;
  /** Basic editor renewal (components/renewal): am-switch row, optionally drawn as a bordered tile. */
  appearance?: "renewal";
  variant?: "row" | "tile";
};

export default function SwitchField({
  name,
  label,
  defaultChecked = false,
  description,
  compact = false,
  disabled = false,
  form,
  onText = "표시 중",
  offText = "숨김",
  canTurnOn = true,
  blockedMessage,
  onCheckedChange,
  appearance,
  variant = "row",
}: SwitchFieldProps) {
  const id = useId();
  const [checked, setChecked] = useState(defaultChecked && canTurnOn);
  const [blocked, setBlocked] = useState(false);
  const effectiveChecked = canTurnOn && checked;
  const showBlockedMessage = blocked && !canTurnOn && blockedMessage;
  const handleCheckedChange = (nextChecked: boolean) => {
    if (nextChecked && !canTurnOn) {
      setChecked(false);
      setBlocked(true);
      return;
    }
    setBlocked(false);
    setChecked(nextChecked);
    onCheckedChange?.(nextChecked);
  };

  if (appearance === "renewal") {
    return (
      <label htmlFor={id} className="am-switch-row" data-variant={variant === "tile" ? "tile" : undefined}>
        <span className="am-switch-copy">
          <span id={`${id}-label`} className="am-switch-label">{label}</span>
          {description && <span id={`${id}-description`} className="am-switch-desc">{description}</span>}
          {showBlockedMessage && <span id={`${id}-blocked`} className="am-switch-warn" aria-live="polite">{blockedMessage}</span>}
        </span>
        <SwitchPrimitive.Root
          id={id}
          name={name}
          form={form}
          checked={effectiveChecked}
          disabled={disabled}
          aria-labelledby={`${id}-label`}
          aria-describedby={[description && `${id}-description`, showBlockedMessage && `${id}-blocked`].filter(Boolean).join(" ") || undefined}
          className={compact ? "am-switch am-switch-sm" : "am-switch"}
          onCheckedChange={handleCheckedChange}
        >
          <SwitchPrimitive.Thumb className="am-switch-thumb" />
        </SwitchPrimitive.Root>
      </label>
    );
  }

  return (
    <label
      htmlFor={id}
      className={compact ? "site-editor-switch-row" : `flex items-start justify-between gap-4 rounded-none border border-zinc-100 bg-white p-4 text-copy transition-colors ${
        disabled ? "cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      <span className="min-w-0">
        <span id={`${id}-label`} className={compact ? "type-label" : "block break-keep font-bold leading-relaxed text-zinc-700"}>{label}</span>
        {description && <span id={`${id}-description`} className="mt-1 block break-keep text-support font-semibold leading-relaxed text-zinc-600">{description}</span>}
        {!compact && (
          <span className={`mt-2 block text-support font-medium ${effectiveChecked ? "text-emerald-700" : "text-zinc-600"}`}>
            {effectiveChecked ? onText : offText}
          </span>
        )}
        {showBlockedMessage && (
          <span id={`${id}-blocked`} className="mt-2 block break-keep text-support font-medium leading-relaxed text-amber-700" aria-live="polite">
            {blockedMessage}
          </span>
        )}
      </span>
      <Switch
        surface="light"
        size={compact ? "sm" : "md"}
        id={id}
        name={name}
        form={form}
        aria-labelledby={`${id}-label`}
        aria-describedby={[description && `${id}-description`, showBlockedMessage && `${id}-blocked`].filter(Boolean).join(" ") || undefined}
        checked={effectiveChecked}
        disabled={disabled}
        onCheckedChange={handleCheckedChange}
      />
    </label>
  );
}
