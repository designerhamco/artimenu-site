"use client";

import { toast } from "sonner";

import { Copy } from "@/app/components/ui/site-icon";
import { amButtonClass } from "@/components/renewal";

/** Copies the account's user ID (계정 정보 › 사용자 ID). */
export default function AccountIdCopyButton({ value }: { value: string }) {
  return (
    <button type="button" className={amButtonClass({ size: "icon" })} data-tone="bare" aria-label="사용자 ID 복사" onClick={async () => {
      try {
        await navigator.clipboard.writeText(value);
        toast.success("사용자 ID를 복사했어요.");
      } catch {
        toast.error("복사하지 못했어요. 직접 선택해 복사해 주세요.");
      }
    }}>
      <Copy aria-hidden="true" />
    </button>
  );
}
