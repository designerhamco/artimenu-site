"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Pencil } from "@/app/components/ui/site-icon";
import { ChevronDown, ChevronUp } from "@/app/components/ui/site-arrow";

/**
 * ①·② 매장의 대기번호 화면 맨 위 안내(2026-12-10 시안 06).
 * 닫기는 없고 접기만 있다. 접은 상태는 이 기기에 오늘 날짜로만 기억해서 다음 날 다시 펼쳐진다.
 */
export default function PickupManualEntryNotice({ menuSiteId, upgradeHref, monthlyIncrease }: {
  menuSiteId: string;
  /** 사장님만: 이용 범위 바꾸기 창 주소. 직원은 null. */
  upgradeHref: string | null;
  monthlyIncrease: string;
}) {
  const storageKey = `artimenu:pickup-manual-notice:${menuSiteId}`;
  const [, rerender] = useState(0);
  const folded = useSyncExternalStore(subscribeStorage, () => readFolded(storageKey), () => false);

  function toggle(next: boolean) {
    try {
      if (next) window.localStorage.setItem(storageKey, todayKey());
      else window.localStorage.removeItem(storageKey);
    } catch { /* 무시 */ }
    rerender((value) => value + 1);
  }

  if (folded) {
    return <section className="am-ops-manualnote" data-folded="true" aria-label="대기번호 직접 입력 안내">
      <span className="am-ops-manualnote-icon" aria-hidden="true"><Pencil /></span>
      <b>번호를 직접 입력하는 중이에요</b>
      <span className="am-ops-manualnote-line">③ 매장 운영이면 주문 번호가 자동으로 붙어요</span>
      <button type="button" className="am-ops-manualnote-fold" aria-expanded="false" onClick={() => toggle(false)}>펼치기<ChevronDown aria-hidden="true" /></button>
    </section>;
  }

  return <section className="am-ops-manualnote" aria-label="대기번호 직접 입력 안내">
    <span className="am-ops-manualnote-icon" aria-hidden="true"><Pencil /></span>
    <div className="am-ops-manualnote-body">
      <strong className="am-ops-manualnote-title">지금은 대기번호를 직접 입력해야 해요</strong>
      <p>③ 매장 운영이면 주문이 들어올 때 번호가 저절로 붙어서, 따로 입력할 필요가 없어요.</p>
      {upgradeHref
        ? <Link href={upgradeHref} className="am-btn am-btn-sm am-btn-primary">③ 매장 운영으로 올리기 · 월 {monthlyIncrease}</Link>
        : <p className="am-ops-manualnote-staff">사장님이 ③ 매장 운영으로 올리면 바뀌어요.</p>}
    </div>
    <button type="button" className="am-ops-manualnote-fold" aria-expanded="true" onClick={() => toggle(true)}>접기<ChevronUp aria-hidden="true" /></button>
  </section>;
}

function subscribeStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function readFolded(storageKey: string) {
  try {
    return window.localStorage.getItem(storageKey) === todayKey();
  } catch {
    return false; // 저장소를 못 쓰면 펼쳐 둔다
  }
}

function todayKey() {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
