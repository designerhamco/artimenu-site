/* eslint-disable @next/next/no-img-element -- Transparent device picture under the live screens. */
import "../tokens.css";
import Link from "next/link";
import { BASIC_ASSETS, won } from "@/lib/basic-page";
import { DINING_ASSETS, DINING_HERO_SCALE, DINING_HERO_SCREENS, DINING_LOOKS } from "@/lib/dining-page";
import { heroScreenMatrix, type HeroQuad } from "@/lib/hero-cafe-motion";
import { menuPlanPricebook } from "@/lib/menu-plan-pricing";
import { SERVICE_HOME_HREFS } from "@/lib/service-home-navigation";
import BasicLooks from "../basic/BasicLooks";
import shared from "../basic/basic.module.css";
import DiningFeatures from "./DiningFeatures";
import DiningScreens from "./DiningScreens";
import DiningStrengths from "./DiningStrengths";
import styles from "./dining.module.css";

const { earlyBird, regular } = menuPlanPricebook.dining;
const place = ({ quad, width, height }: { quad: HeroQuad; width: number; height: number }) =>
  heroScreenMatrix(quad.map(([x, y]) => [x * DINING_HERO_SCALE, y * DINING_HERO_SCALE]) as unknown as HeroQuad, width, height);

export default function DiningPage() {
  return (
    <div className={shared.page}>
      <section className={shared.hero} aria-labelledby="dining-title">
        <h1 id="dining-title">한 장씩 넘겨 보는<br />다이닝 메뉴판</h1>
        <p className={shared.lead}>레스토랑 · 와인바 · 코스 식당에 잘 맞아요.</p>
        <div className={shared.devices} role="img" aria-label="태블릿과 휴대폰에서 커버, 코스, 단품, 와인 장이 함께 넘어가는 모습">
          <div className={styles.stage}>
            <img src={`${DINING_ASSETS}hero.webp`} alt="" width={2520} height={1620} decoding="async" fetchPriority="high" />
            <DiningScreens tablet={place(DINING_HERO_SCREENS.tablet)} phone={place(DINING_HERO_SCREENS.phone)} />
          </div>
        </div>
      </section>
      <section className={shared.section} aria-labelledby="dining-strengths">
        <div className={shared.heading}><h2 id="dining-strengths">코스도 와인도 분위기도<br />메뉴판에 그대로 담아요</h2></div>
        <DiningStrengths />
      </section>
      <section className={shared.section} aria-labelledby="dining-features">
        <DiningFeatures heading={<div className={shared.heading}><h2 id="dining-features">만들고, 보여주고, 받는 것까지<br />메뉴판 하나로 돼요</h2></div>} />
        <p className={shared.note}>호출과 주문은 고른 요금제에 따라 쓸 수 있어요.</p>
      </section>
      <section className={shared.section} aria-labelledby="dining-looks">
        <div className={shared.free}>
          <div className={shared.freeCopy}>
            <h2 id="dining-looks">디자인은 몇 번을 바꿔도<br />추가 요금 0원</h2>
            <p>넣어 둔 메뉴와 가격은 그대로 남아요.</p>
            <div className={shared.price}><b>한 달 {won(earlyBird)}원부터 쓸 수 있어요</b><span>오픈 멤버 가격 · 정가 {won(regular)}원</span><Link href="/pricing">요금 보기</Link></div>
          </div>
          <BasicLooks pictures={DINING_LOOKS} tablets />
        </div>
      </section>
      <section className={shared.section} aria-labelledby="dining-others">
        <div className={shared.heading}><h2 id="dining-others">우리 매장에는<br />이게 더 맞을까요?</h2></div>
        <div className={shared.others}>
          <Link href={SERVICE_HOME_HREFS.basic} className={shared.card} data-other="basic"><div className={shared.cardCopy}><h3>베이직</h3><p>한 장에 다 보여주는 메뉴판</p></div><img src={`${DINING_ASSETS}other-basic.webp`} alt="" loading="lazy" decoding="async" /></Link>
          <Link href={SERVICE_HOME_HREFS.display} className={shared.card} data-other="display"><div className={shared.cardCopy}><h3>디스플레이</h3><p>TV에 거는 메뉴판</p></div><img src={`${BASIC_ASSETS}other-display.webp`} alt="" loading="lazy" decoding="async" /></Link>
        </div>
      </section>
    </div>
  );
}
