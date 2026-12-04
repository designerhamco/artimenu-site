import { redirect } from "next/navigation";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const FORWARDED_KEYS = ["error", "message", "inquiryPage", "inquiryQuery", "inquiryStatus"] as const;

/**
 * 문의하기 (2026-12-04 renewal, Inq canvas): "1:1 문의" links everywhere point here. The inquiry list lives in
 * My Page (`/mypage?tab=inquiries`), so this route forwards there. A bare visit opens the 문의하기 dialog
 * (`compose=1`); a visit carrying a result or list state (e.g. `?message=inquiry-created`) keeps it closed.
 */
export default async function InquiriesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const target = new URLSearchParams({ tab: "inquiries" });

  for (const key of FORWARDED_KEYS) {
    const raw = params[key];
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (value) target.set(key, value);
  }

  if (target.size === 1) target.set("compose", "1");

  redirect(`/mypage?${target.toString()}`);
}
