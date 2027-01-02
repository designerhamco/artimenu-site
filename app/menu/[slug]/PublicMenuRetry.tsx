"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

const FIRST_RETRY_MS = 5_000;
const MAX_RETRY_MS = 30_000;

/** 메뉴판은 있는데 잠깐 읽지 못했을 때 (2027-01-03). 매장 TV처럼 아무도 누르지 않는 화면도 스스로 돌아온다. */
export default function PublicMenuRetry() {
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (pending) return;
    // 여러 화면이 같은 순간에 몰리지 않게 조금씩 어긋나게 부른다.
    const delay = Math.min(FIRST_RETRY_MS * 2 ** attempt, MAX_RETRY_MS) * (1 + Math.random() * 0.3);
    const timer = window.setTimeout(() => {
      setAttempt((current) => current + 1);
      startTransition(() => router.refresh());
    }, delay);
    return () => window.clearTimeout(timer);
  }, [attempt, pending, router]);

  return (
    <main className="site-gutter flex min-h-screen items-center justify-center bg-zinc-50 py-24 text-zinc-950">
      <section className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-sm" role="status">
        <h1 className="type-page-title">메뉴판을 불러오지 못했어요.</h1>
        <p className="type-page-description mt-4 text-zinc-500">
          잠시 후 자동으로 다시 불러와요.
        </p>
        <button
          type="button"
          className="site-button site-button-primary mt-7 inline-flex items-center justify-center"
          disabled={pending}
          onClick={() => startTransition(() => router.refresh())}
        >
          {pending ? "불러오는 중" : "다시 불러오기"}
        </button>
      </section>
    </main>
  );
}
