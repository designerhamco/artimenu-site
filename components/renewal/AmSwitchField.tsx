"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import { useId, useState, type ReactNode } from "react";

/** Renewal switch row: label (+ description) left, 44×24 switch right. Submits like the shared SwitchField ("on"). */
export default function AmSwitchField({ name, label, description, defaultChecked = false, disabled = false, emphasis = false, size = "md", onCheckedChange }: {
  name: string;
  label: ReactNode;
  description?: ReactNode;
  defaultChecked?: boolean;
  disabled?: boolean;
  emphasis?: boolean;
  size?: "md" | "sm";
  onCheckedChange?: (checked: boolean) => void;
}) {
  const id = useId();
  const [checked, setChecked] = useState(defaultChecked);
  return (
    <label htmlFor={id} className="am-switch-row" data-emphasis={emphasis || undefined}>
      <span className="am-switch-copy">
        <span id={`${id}-label`} className="am-switch-label">{label}</span>
        {description && <span id={`${id}-desc`} className="am-switch-desc">{description}</span>}
      </span>
      <SwitchPrimitive.Root
        id={id}
        name={name}
        checked={checked}
        disabled={disabled}
        aria-labelledby={`${id}-label`}
        aria-describedby={description ? `${id}-desc` : undefined}
        className={size === "sm" ? "am-switch am-switch-sm" : "am-switch"}
        onCheckedChange={(next) => {
          setChecked(next);
          onCheckedChange?.(next);
        }}
      >
        <SwitchPrimitive.Thumb className="am-switch-thumb" />
      </SwitchPrimitive.Root>
    </label>
  );
}
