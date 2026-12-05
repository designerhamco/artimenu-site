"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import SitePageHeader from "./SitePageHeader";

/*
 * Error and empty-route screen (sheet ⑥ 오류 화면, 2026-12-06): no picture, a small Latin code (404 / 500), a bold
 * title, two short lines, then the actions. Shared by the site 404 and the My Page error boundary.
 */
export default function SiteErrorScreen({ code, title, description, children }: {
  code: string;
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="site-error-screen" aria-labelledby="site-error-title">
      <span className="site-error-code">{code}</span>
      <SitePageHeader id="site-error-title" title={title} description={description} descriptionPurpose="state">
        <div className="site-error-actions">{children}</div>
      </SitePageHeader>
    </section>
  );
}

/** 이전으로: one step back, or home when the page was opened directly. */
export function SiteErrorBackButton() {
  const router = useRouter();
  return (
    <button type="button" className="site-button site-button-outline" onClick={() => {
      if (history.length > 1) router.back();
      else router.push("/");
    }}>이전으로</button>
  );
}

export function SiteErrorHomeLink({ label = "홈으로" }: { label?: string }) {
  return <Link href="/" className="site-button site-button-primary">{label}</Link>;
}
