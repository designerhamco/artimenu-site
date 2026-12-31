/* eslint-disable @next/next/no-img-element -- Pictures of the other two menus. */
import "../tokens.css";
import Link from "next/link";
import { BASIC_ASSETS, won } from "@/lib/basic-page";
import { DINING_ASSETS } from "@/lib/dining-page";
import { DISPLAY_LOOKS } from "@/lib/display-page";
import { displayPricing } from "@/lib/display-pricing";
import { SERVICE_HOME_HREFS } from "@/lib/service-home-navigation";
import BasicLooks from "../basic/BasicLooks";
import shared from "../basic/basic.module.css";
import DisplayFeatures from "./DisplayFeatures";
import DisplayStrengths from "./DisplayStrengths";
import Tv from "./Tv";
import styles from "./display.module.css";

export default function DisplayPage() {
  return (
    <div className={shared.page}>
      <section className={shared.hero} aria-labelledby="display-title">
        <h1 id="display-title">TV에 크게 띄우는<br />디스플레이 메뉴판</h1>
        <p className={shared.lead}>카페 · 패스트푸드 · 푸드코트에 잘 맞아요.</p>
        <div className={styles.row} role="img" aria-label="천장에 나란히 걸린 TV 세 대에 메뉴, 영상, 전체 메뉴가 보이는 모습">
          <Tv hung first className={styles.left} pictures={["screen-split"]} />
          <Tv hung first className={styles.right} pictures={["screen-menu"]} />
          <Tv hung className={styles.middle} pictures={["video"]} />
        </div>
      </section>
      <section className={`${shared.section} ${styles.near}`} aria-labelledby="display-strengths">
        <div className={shared.heading}><h2 id="display-strengths">매장 TV가 그대로<br />메뉴판이 돼요</h2></div>
        <DisplayStrengths />
      </section>
      <section className={shared.section} aria-labelledby="display-features">
        <DisplayFeatures heading={<div className={shared.heading}><h2 id="display-features">만들고, 띄우고, 부르는 것까지<br />메뉴판 하나로 돼요</h2></div>} />
        <p className={shared.note}>TV마다 인터넷 앱이나 TV 스틱이 하나씩 필요해요.</p>
      </section>
      <section className={shared.section} aria-labelledby="display-looks">
        <div className={shared.free}>
          <div className={shared.freeCopy}>
            <h2 id="display-looks">디자인은 몇 번을 바꿔도<br />추가 요금 0원</h2>
            <p>넣어 둔 메뉴와 가격은 그대로 남아요.</p>
            <div className={shared.price}><b>한 달 {won(displayPricing.earlyBirdMonthly)}원에 쓸 수 있어요</b><span>오픈 멤버 가격 · 정가 {won(displayPricing.regularMonthly)}원</span><Link href="/pricing">요금 보기</Link></div>
          </div>
          <BasicLooks pictures={DISPLAY_LOOKS} tvs />
        </div>
      </section>
      <section className={shared.section} aria-labelledby="display-others">
        <div className={shared.heading}><h2 id="display-others">우리 매장에는<br />이게 더 맞을까요?</h2></div>
        <div className={shared.others}>
          <Link href={SERVICE_HOME_HREFS.basic} className={shared.card} data-other="basic"><div className={shared.cardCopy}><h3>베이직</h3><p>한 장에 다 보여주는 메뉴판</p></div><img src={`${DINING_ASSETS}other-basic.webp`} alt="" loading="lazy" decoding="async" /></Link>
          <Link href={SERVICE_HOME_HREFS.dining} className={shared.card} data-other="dining"><div className={shared.cardCopy}><h3>다이닝</h3><p>한 장씩 넘겨 보는 메뉴판</p></div><img src={`${BASIC_ASSETS}other-dining.webp`} alt="" loading="lazy" decoding="async" /></Link>
        </div>
      </section>
    </div>
  );
}
