"use client";

import { useEffect } from "react";

import SiteErrorScreen, { SiteErrorHomeLink } from "@/components/layout/SiteErrorScreen";

/** My Page error boundary in the sheet ⑥ error look (500); same retry and home actions as before. */
export default function MyPageError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error("[mypage] render failed", error);
  }, [error]);

  return (
    <main className="site-management-scope site-gutter min-h-screen bg-white text-zinc-950">
      <SiteErrorScreen code="500" title="마이페이지를 불러오지 못했어요" description={<>잠시 뒤 다시 시도해 주세요.<br />계속되면 고객센터로 알려 주세요.</>}>
        <button type="button" onClick={() => unstable_retry()} className="site-button site-button-outline">다시 시도</button>
        <SiteErrorHomeLink label="홈으로 이동" />
      </SiteErrorScreen>
    </main>
  );
}
