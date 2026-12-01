"use client";

import { EDITOR_SAVED_EVENT } from "@/lib/menu-editor-events";
import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

export default function MenuEditorToastBridge({ message, error, description }: { message?: string | null; error?: string | null; description?: string }) {
  const lastToastKeyRef = useRef("");
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const toastKey = `${message ?? ""}:${error ?? ""}`;
    if (!message && !error) {
      lastToastKeyRef.current = "";
      return;
    }
    if (lastToastKeyRef.current === toastKey) return;

    lastToastKeyRef.current = toastKey;

    if (error) {
      toast.error(error);
      return;
    }

    if (message) {
      toast.success(message, { description });
      window.dispatchEvent(new Event(EDITOR_SAVED_EVENT));
    }
  }, [message, error, description]);

  useEffect(() => {
    if (!message || error) return;
    if (!searchParams.has("message") && !searchParams.has("error")) return;

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("message");
    nextParams.delete("error");
    nextParams.delete("saved");

    const query = nextParams.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [error, message, pathname, router, searchParams]);

  return null;
}
