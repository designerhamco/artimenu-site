"use client";

import "./tokens.css";
import "./promo-band.css";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { X } from "@/app/components/ui/site-icon";
import { PROMOTION_END_DATE } from "@/lib/policy-dates";
import { isOpenDiscountPeriod } from "@/lib/promotion-policy";
import { serviceTierPricebook } from "@/lib/service-tiers";
import { getPromoBand, promoBandDay, PROMO_BAND_OFF_ATTRIBUTE, PROMO_BAND_STORAGE_PREFIX, type PromoBandId } from "@/lib/site-promo-band";

/*
 * 헤더 위 홍보 띠 (2026-12-30 시안 K1 · D1). 바탕색 위에 글과 그림 한 묶음을 가운데에 둔다.
 * 홍보물이라 색은 사이트 색을 따르지 않고 띠마다 따로 정한다. 가격과 기간은 요금표에서 읽는다.
 * 띠는 페이지와 함께 올라가 사라지고, 고정된 헤더는 띠 높이(--site-promo-offset)만큼 내려와 있다가 맨 위에 붙는다.
 */

const won = (value: number) => value.toLocaleString("ko-KR");

function OpenSaleBand() {
  const price = won(serviceTierPricebook.basic.menu.openMember);
  return (
    <Link href="/pricing" className="am-promo-in">
      <span className="am-promo-copy">
        <b><span className="am-promo-wide">오픈 얼리버드, 베이직 </span><span className="am-promo-narrow">오픈 얼리버드 </span><em>월 {price}원</em>부터</b>
        <span><span className="am-promo-wide">{PROMOTION_END_DATE}까지 시작하면 해지 전까지 그대로</span><span className="am-promo-narrow">{PROMOTION_END_DATE}까지 시작하면 유지</span></span>
      </span>
      <span className="am-promo-art am-promo-ticket" aria-hidden="true">
        <span className="am-promo-coin">₩</span>
        <span className="am-promo-ticket-shadow"><span className="am-promo-ticket-body"><span><small>월 · 베이직</small>{price}</span><span>OPEN</span></span></span>
      </span>
      <span className="am-promo-cta">요금 보기</span>
    </Link>
  );
}

function DesignRequestBand() {
  return (
    <Link href="/apply/design-request" className="am-promo-in">
      <span className="am-promo-copy">
        <b><span className="am-promo-tag am-promo-wide">DESIGN</span>대표 이미지, <em>대신 만들어</em> 드려요</b>
        <span><span className="am-promo-wide">메뉴판 맨 위 대표 이미지와 커버 페이지 이미지 디자인 의뢰</span><span className="am-promo-narrow">대표·커버 이미지 디자인 의뢰</span></span>
      </span>
      <span className="am-promo-art am-promo-cards" aria-hidden="true">
        {/* eslint-disable @next/next/no-img-element -- three already-sized 240px covers */}
        <img src="/assets/promo-v1/cover-1.webp" alt="" width={78} height={52} decoding="async" />
        <img src="/assets/promo-v1/cover-2.webp" alt="" width={78} height={52} decoding="async" />
        <img src="/assets/promo-v1/cover-3.webp" alt="" width={78} height={52} decoding="async" />
        {/* eslint-enable @next/next/no-img-element */}
      </span>
      <span className="am-promo-cta">의뢰하기</span>
    </Link>
  );
}

const BAND_LABELS: Record<PromoBandId, string> = { "open-sale": "오픈 얼리버드 안내", "design-request": "디자인 의뢰 안내" };

export default function AmPromoBand({ pathname }: { pathname: string }) {
  const band = getPromoBand(pathname, isOpenDiscountPeriod());
  const element = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const target = element.current;
    if (!band || !target) return;
    // Where the browser can tie the header to the scroll position itself (Navbar.module.css), it only needs the band's height:
    // a script that moves the header on every scroll event arrives a frame late and the header seems to drag behind the page.
    const scrollLinked = typeof CSS !== "undefined" && CSS.supports("animation-timeline: scroll()");
    const update = () => {
      // A closed band is display:none (height 0), so the header returns to the top.
      const height = target.offsetHeight;
      root.style.setProperty("--site-promo-offset", `${!height ? 0 : scrollLinked ? height : Math.max(0, Math.round(target.getBoundingClientRect().bottom))}px`);
    };
    const resize = new ResizeObserver(update);
    resize.observe(target);
    update();
    if (!scrollLinked) window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", update); window.removeEventListener("resize", update);
      root.style.removeProperty("--site-promo-offset");
    };
  }, [band]);

  if (!band) return null;

  const close = () => {
    const root = document.documentElement;
    const closed = new Set((root.getAttribute(PROMO_BAND_OFF_ATTRIBUTE) ?? "").split(" ").filter(Boolean));
    closed.add(band);
    root.setAttribute(PROMO_BAND_OFF_ATTRIBUTE, [...closed].join(" "));
    try { localStorage.setItem(PROMO_BAND_STORAGE_PREFIX + band, promoBandDay()); } catch { /* Without storage the band only stays closed until the next page load. */ }
  };

  return (
    <aside ref={element} className="am-promo" data-promo-band={band} aria-label={BAND_LABELS[band]}>
      {band === "open-sale" ? <OpenSaleBand /> : <DesignRequestBand />}
      <button type="button" className="am-promo-close" onClick={close} aria-label="오늘 하루 닫기"><X size={18} aria-hidden="true" /></button>
    </aside>
  );
}
