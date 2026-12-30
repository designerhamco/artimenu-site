import { getActiveMenuTimeSaleEndMs, type MenuTimeSaleDisplaySource } from "./menu-time-sale-display";

/** 지금부터 다음 가격 변경(진행 중인 기간할인의 끝 · 다음 할인의 시작)까지 남은 시간. 서버 시계로 재서 기기 시계가 틀려도 맞다. */
export function getNextPriceChangeDelayMs(timeSales: MenuTimeSaleDisplaySource[], nextStartAt: string | null | undefined, nowMs: number): number | null {
  const times = [...timeSales.map(sale => getActiveMenuTimeSaleEndMs(sale, nowMs)), nextStartAt ? Date.parse(nextStartAt) : null]
    .filter((time): time is number => time != null && Number.isFinite(time) && time > nowMs);
  return times.length ? Math.min(...times) - nowMs : null;
}
