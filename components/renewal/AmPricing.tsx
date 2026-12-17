"use client";

import "./tokens.css";
import "./renewal.css";
import "./pricing.css";

import Link from "next/link";
import { useState } from "react";
import { Check, Minus } from "@/app/components/ui/site-icon";
import { displayPricing } from "@/lib/display-pricing";
import { PROMOTION_PERIOD_LABEL } from "@/lib/policy-dates";
import { SERVICE_TIERS, SERVICE_TIER_LABELS, serviceTierPricebook, type ServiceTier } from "@/lib/service-tiers";
import { amButtonClass } from "./index";

/*
 * 요금 안내 (/pricing, 2026-12-10 Pricing / PricingMobile 시안).
 * 가격은 lib/service-tiers · lib/display-pricing에서만 읽는다.
 */

type Service = "basic" | "dining";
const SERVICE_LABELS: Record<Service, string> = { basic: "베이직", dining: "다이닝" };
const won = (value: number) => value.toLocaleString("ko-KR");

type Item = { text: string; kind: "yes" | "plus" | "no" };
const PLAN_COPY: Record<ServiceTier, { description: string; items: Item[] }> = {
  menu: {
    description: "메뉴판과 QR만 써요",
    items: [
      { text: "메뉴판 · 대표 QR", kind: "yes" },
      { text: "한·영·중·일 4개 언어", kind: "yes" },
      { text: "대기번호 (직접 입력)", kind: "yes" },
      { text: "직원 호출", kind: "no" },
      { text: "주문 · 주방 · 매출", kind: "no" },
    ],
  },
  call: {
    description: "손님이 테이블에서 직원을 불러요",
    items: [
      { text: "①의 모든 기능", kind: "yes" },
      { text: "직원 호출 · 테이블 QR", kind: "plus" },
      { text: "테이블 · 키오스크 배치도", kind: "plus" },
      { text: "주문 · 주방 · 매출", kind: "no" },
    ],
  },
  operations: {
    description: "손님 주문부터 주방 · 매출까지",
    items: [
      { text: "②의 모든 기능", kind: "yes" },
      { text: "테이블 주문 · 주방 화면", kind: "plus" },
      { text: "매출 · 조리 완료 알림톡", kind: "plus" },
      { text: "대기번호에 주문 번호 자동", kind: "plus" },
    ],
  },
};

type Cell = true | false | string;
const ROWS: { label: string; short: string; note?: string; cells: [Cell, Cell, Cell]; shortCells?: [Cell, Cell, Cell] }[] = [
  { label: "메뉴판 · 대표 QR", short: "메뉴판 · QR", cells: [true, true, true] },
  { label: "한·영·중·일 4개 언어", short: "4개 언어", cells: [true, true, true] },
  { label: "같은 서비스 템플릿 교체", short: "템플릿 교체", note: "추가 요금 없음", cells: [true, true, true] },
  { label: "대기번호 · 고객 대기판", short: "대기번호", cells: ["직접 입력", "직접 입력", "주문 번호 자동"], shortCells: ["직접", "직접", "자동"] },
  { label: "직원 호출 · 테이블별 QR", short: "직원 호출 · 테이블 QR", cells: [false, true, true] },
  { label: "테이블 · 키오스크 배치도", short: "테이블 · 키오스크 배치도", cells: [false, true, true] },
  { label: "손님 테이블 주문 · 직원 주문 받기", short: "테이블 주문", cells: [false, false, true] },
  { label: "주방 화면 · 매출", short: "주방 화면 · 매출", cells: [false, false, true] },
  { label: "조리 완료 알림톡", short: "조리 완료 알림톡", note: `1건 ${serviceTierPricebook.alimtalkPerMessage}원, 미리 충전`, cells: [false, false, true] },
];

const FAQ = [
  { q: "30일 무료 체험이 끝나면 어떻게 되나요?", a: "구매 화면에서 고른 범위 금액으로 첫 결제가 돼요. 체험 중에는 무엇을 골랐든 ③까지 모두 써 볼 수 있고, 그 전에 해지하면 결제되지 않아요." },
  { q: "범위는 나중에 바꿀 수 있나요?", a: "마이페이지에서 언제든 바꿔요. 올리면 바로 열리고 다음 결제일까지 남은 날만큼 차액만 결제돼요. 내리면 다음 결제일부터 바뀌어요." },
  { q: "테이블이 많으면 더 비싼가요?", a: "아니요. 메뉴판 하나의 가격이라 테이블 수와 상관없어요." },
  { q: "무료 체험은 몇 번 할 수 있나요?", a: "계정당 한 번이에요. 결제수단을 등록하고 시작해요." },
];

function Mark({ value, short }: { value: Cell; short?: Cell }) {
  if (value === true) return <span className="am-price-mark"><Check size={20} role="img" aria-label="있음" /></span>;
  if (value === false) return <span className="am-price-mark is-off"><Minus size={20} role="img" aria-label="없음" /></span>;
  return <><span className="am-price-long">{value}</span><span className="am-price-short" aria-hidden="true">{String(short ?? value)}</span></>;
}

export default function AmPricing() {
  const [service, setService] = useState<Service>("basic");
  const prices = serviceTierPricebook[service];
  const setDiscount = serviceTierPricebook.displaySetDiscount;
  const setExample = prices.menu.openMember + displayPricing.earlyBirdMonthly - setDiscount;

  return (
    <div className="am-price">
      <header className="am-price-head">
        <h1>요금 안내</h1>
        <p>메뉴판 하나마다 월 구독이에요. 처음 30일은 무료, 테이블 수와 상관없이 같은 가격이에요.</p>
      </header>

      <div className="am-price-seg" role="radiogroup" aria-label="서비스">
        {(Object.keys(SERVICE_LABELS) as Service[]).map(key => (
          <button key={key} type="button" role="radio" aria-checked={service === key} className={service === key ? "is-on" : undefined} onClick={() => setService(key)}>
            {SERVICE_LABELS[key]}
          </button>
        ))}
      </div>

      <div className="am-price-plans" aria-live="polite">
        {SERVICE_TIERS.map(tier => {
          const copy = PLAN_COPY[tier];
          const price = prices[tier];
          const top = tier === "operations";
          return (
            <section key={tier} className={`am-price-plan${top ? " is-top" : ""}`} aria-labelledby={`price-plan-${tier}`}>
              {top ? <span className="am-price-tag">30일 체험은 ③으로</span> : null}
              <div className="am-price-plan-head">
                <div>
                  <div className="am-price-lv">{SERVICE_TIER_LABELS[tier].mark}</div>
                  <h2 id={`price-plan-${tier}`}>{SERVICE_TIER_LABELS[tier].name}</h2>
                  <p>{copy.description}</p>
                </div>
                <div className="am-price-amount">
                  <b>{won(price.openMember)}<small>원 / 월</small></b>
                  <span><s>정가 {won(price.regular)}원</s><em>오픈 멤버 가격</em></span>
                </div>
              </div>
              <ul className="am-price-inc">
                {copy.items.map(item => (
                  <li key={item.text} className={item.kind === "no" ? "is-off" : item.kind === "plus" ? "is-plus" : undefined}>
                    {item.kind === "no" ? <Minus size={18} aria-hidden="true" /> : <Check size={18} aria-hidden="true" />}
                    <span>{item.text}{item.kind === "no" ? <span className="sr-only"> (없음)</span> : null}</span>
                  </li>
                ))}
              </ul>
              <Link href={`/templates?plan=${service}`} className={amButtonClass({ variant: top ? "primary" : "outline", size: "lg", block: true })}>템플릿 고르고 시작</Link>
            </section>
          );
        })}
      </div>

      <dl className="am-price-facts">
        <div><dt>오픈 멤버 가격</dt><dd>{PROMOTION_PERIOD_LABEL}에 시작한 구독은 해지하기 전까지 이 가격이 계속돼요.</dd></div>
        <div><dt>범위는 언제든 바꿔요</dt><dd>올리면 바로 열리고 남은 날만큼만 결제, 내리면 다음 결제일부터예요.</dd></div>
        <div><dt>템플릿 교체 무료</dt><dd>같은 서비스의 다른 템플릿으로 추가 요금 없이 바꿔요. 부가세 포함 금액이에요.</dd></div>
      </dl>

      <section className="am-price-block" aria-labelledby="price-compare">
        <div className="am-price-block-head"><h2 id="price-compare">범위별 기능</h2><span>모든 범위에서 대기번호를 쓸 수 있어요</span></div>
        <table className="am-price-table">
          <colgroup><col className="am-price-col-k" /><col /><col /><col className="am-price-col-on" /></colgroup>
          <thead>
            <tr>
              <th scope="col">기능</th>
              {SERVICE_TIERS.map(tier => <th key={tier} scope="col"><b>{SERVICE_TIER_LABELS[tier].mark}</b><span className="am-price-long">{SERVICE_TIER_LABELS[tier].name}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(row => (
              <tr key={row.label}>
                <th scope="row"><span className="am-price-long">{row.label}</span><span className="am-price-short">{row.short}</span>{row.note ? <small className="am-price-long">{row.note}</small> : null}</th>
                {row.cells.map((cell, index) => <td key={index}><Mark value={cell} short={row.shortCells?.[index]} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="am-price-block" aria-labelledby="price-display">
        <div className="am-price-block-head"><h2 id="price-display">디스플레이</h2><span>매장 TV · 모니터에 띄우는 메뉴판</span></div>
        <div className="am-price-two">
          <div className="am-price-box">
            <h3>디스플레이 메뉴판</h3>
            <p>디스플레이 하나로 TV 여러 대에 서로 다른 페이지를 띄워요. 주문·호출 없이 화면 전용이에요.</p>
            <div className="am-price-amount is-inline">
              <b>{won(displayPricing.earlyBirdMonthly)}<small>원 / 월</small></b>
              <span><s>정가 {won(displayPricing.regularMonthly)}원</s><em>오픈 멤버 가격</em></span>
            </div>
            <ul className="am-price-inc">
              <li><Check size={18} aria-hidden="true" /><span>TV마다 다른 페이지 (TV 대수 상관없음)</span></li>
              <li><Check size={18} aria-hidden="true" /><span>이미지 · 영상(MP4) 직접 올리기</span></li>
              <li><Check size={18} aria-hidden="true" /><span>한·영·중·일 4개 언어 · 기간 할인</span></li>
            </ul>
            <Link href="/templates?plan=display" className={amButtonClass({ size: "lg" })}>디스플레이 템플릿 보기</Link>
          </div>
          <div className="am-price-box is-set">
            <h3>함께 쓰면 매달 {won(setDiscount)}원 할인</h3>
            <p>디스플레이를 쓰는 동안, 같은 계정의 베이직·다이닝 메뉴판 하나에서 매달 {won(setDiscount)}원을 빼 드려요. 다음 정기결제부터 자동으로 적용돼요.</p>
            <dl className="am-price-sum">
              <div><dt>{SERVICE_LABELS[service]} ① 메뉴판</dt><dd>{won(prices.menu.openMember)}원</dd></div>
              <div><dt>디스플레이</dt><dd>{won(displayPricing.earlyBirdMonthly)}원</dd></div>
              <div><dt>세트 할인</dt><dd className="is-accent">−{won(setDiscount)}원</dd></div>
              <div className="is-total"><dt>매달</dt><dd>{won(setExample)}원</dd></div>
            </dl>
            <p className="am-price-fine">디스플레이를 해지하면 다음 결제부터 원래 가격이에요. 할인은 메뉴판 하나에만 들어가요.</p>
          </div>
        </div>
      </section>

      <section className="am-price-block" aria-labelledby="price-extra">
        <div className="am-price-block-head"><h2 id="price-extra">따로 쓰는 만큼</h2></div>
        <div className="am-price-two">
          <div className="am-price-box is-row">
            <div><h3>조리 완료 알림톡</h3><p>③에서 손님에게 ‘음식 나왔어요’를 카카오톡으로 보내요. 미리 충전하고, 남은 돈은 환불 신청할 수 있어요.</p></div>
            <b>1건 {serviceTierPricebook.alimtalkPerMessage}원</b>
          </div>
          <div className="am-price-box is-row">
            <div><h3>아티메뉴 커스텀</h3><p>브랜드에 맞춘 메뉴판을 따로 만들어 드려요. 상담 후 견적을 알려 드려요.</p><Link href="/apply/custom" className="am-price-link">상담 신청하기</Link></div>
            <b>별도 견적</b>
          </div>
        </div>
      </section>

      <section className="am-price-block" aria-labelledby="price-faq">
        <div className="am-price-block-head"><h2 id="price-faq">자주 묻는 질문</h2><Link href="/faq" className="am-price-link">고객센터 전체 보기</Link></div>
        <dl className="am-price-faq">
          {FAQ.map(item => <div key={item.q}><dt>{item.q}</dt><dd>{item.a}</dd></div>)}
        </dl>
      </section>

      <div className="am-price-cta">
        <div><h2>먼저 템플릿부터 골라 보세요</h2><p>템플릿을 고른 뒤 구매 화면에서 범위를 정하고, 30일 동안 무료로 써 봐요.</p></div>
        <Link href="/templates" className={amButtonClass({ variant: "primary", size: "lg" })}>템플릿 보러 가기</Link>
      </div>
    </div>
  );
}
