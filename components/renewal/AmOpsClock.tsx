"use client";

import { useEffect, useState } from "react";

const format = (date: Date) => new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);

/** Store time (KST) at the end of the store operations bar; drawn after mount so server and browser agree. */
export default function AmOpsClock() {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setNow(format(new Date()));
    tick();
    const timer = window.setInterval(tick, 15_000);
    return () => window.clearInterval(timer);
  }, []);
  return <time className="am-ops-clock" aria-label={now ? `지금 시각 ${now}` : undefined} suppressHydrationWarning>{now ?? " "}</time>;
}
