/* eslint-disable @next/next/no-img-element -- Transparent device pictures layered on top of each other. */
import "../tokens.css";
import Link from "next/link";
import { BASIC_ASSETS, won } from "@/lib/basic-page";
import { menuPlanPricebook } from "@/lib/menu-plan-pricing";
import { SERVICE_HOME_HREFS } from "@/lib/service-home-navigation";
import BasicFeatures from "./BasicFeatures";
import BasicLooks from "./BasicLooks";
import BasicPlaces from "./BasicPlaces";
import styles from "./basic.module.css";

const { earlyBird, regular } = menuPlanPricebook.basic;

export default function BasicPage() {
  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="basic-title">
        <h1 id="basic-title">한 장에 다 보여주는<br />베이직 메뉴판</h1>
        <p className={styles.lead}>카페 · 베이커리 · 분식에 잘 맞아요.</p>
        <div className={styles.devices} role="img" aria-label="태블릿과 휴대폰에 열린 리얼 맛차 메뉴판">
          {[1, 2, 3].map(n => <img key={n} src={`${BASIC_ASSETS}hero-${n}.webp`} alt="" width={2520} height={1620} decoding="async" fetchPriority={n === 1 ? "high" : "low"} />)}
        </div>
      </section>
      <section className={styles.section} aria-labelledby="basic-places">
        <div className={styles.heading}><h2 id="basic-places">메뉴판 하나면<br />매장 어디서나 보여요</h2><p className={styles.lead}>한 번 고치면 모든 화면이 같이 바뀌어요.</p></div>
        <BasicPlaces />
      </section>
      <section className={styles.section} aria-labelledby="basic-features">
        <BasicFeatures heading={<div className={styles.heading}><h2 id="basic-features">만들고, 보여주고, 받는 것까지<br />메뉴판 하나로 돼요</h2></div>} />
        <p className={styles.note}>호출과 주문은 고른 요금제에 따라 쓸 수 있어요.</p>
      </section>
      <section className={styles.section} aria-labelledby="basic-looks">
        <div className={styles.free}>
          <div className={styles.freeCopy}>
            <h2 id="basic-looks">디자인은 몇 번을 바꿔도<br />추가 요금 0원</h2>
            <p>넣어 둔 메뉴와 가격은 그대로 남아요.</p>
            <div className={styles.price}><b>한 달 {won(earlyBird)}원부터 쓸 수 있어요</b><span>오픈 멤버 가격 · 정가 {won(regular)}원</span><Link href="/pricing">요금 보기</Link></div>
          </div>
          <BasicLooks />
        </div>
      </section>
      <section className={styles.section} aria-labelledby="basic-others">
        <div className={styles.heading}><h2 id="basic-others">우리 매장에는<br />이게 더 맞을까요?</h2></div>
        <div className={styles.others}>
          <Link href={SERVICE_HOME_HREFS.dining} className={styles.card} data-other="dining"><div className={styles.cardCopy}><h3>다이닝</h3><p>한 장씩 넘겨 보는 메뉴판</p></div><img src={`${BASIC_ASSETS}other-dining.webp`} alt="" loading="lazy" decoding="async" /></Link>
          <Link href={SERVICE_HOME_HREFS.display} className={styles.card} data-other="display"><div className={styles.cardCopy}><h3>디스플레이</h3><p>TV에 거는 메뉴판</p></div><img src={`${BASIC_ASSETS}other-display.webp`} alt="" loading="lazy" decoding="async" /></Link>
        </div>
      </section>
    </div>
  );
}
