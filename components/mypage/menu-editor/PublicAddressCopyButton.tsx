"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Check, Copy } from "@/app/components/ui/site-icon";

/** Copies the absolute public menu address shown in the editor header meta line. */
export default function PublicAddressCopyButton({ url, appearance }: { url: string; appearance?: "renewal" }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL(url, window.location.origin).toString());
      setCopied(true);
      toast.success("공개 주소를 복사했습니다.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("주소를 복사하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={appearance === "renewal" ? "am-btn am-btn-icon" : "site-button site-button-outline site-button-icon"}
      data-icon-size={appearance === "renewal" ? undefined : "compact"}
      aria-label={copied ? "공개 주소 복사 완료" : "공개 주소 복사"}
    >
      {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
    </button>
  );
}
