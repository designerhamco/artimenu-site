/* eslint-disable @next/next/no-img-element -- Pictures of the two menus. */
import "../tokens.css";
import Link from "next/link";
import { BASIC_ASSETS, won } from "@/lib/basic-page";
import { DINING_ASSETS } from "@/lib/dining-page";
import { CARD_READER_READY } from "@/lib/operations-page";
import { serviceTierPricebook } from "@/lib/service-tiers";
import { SERVICE_HOME_HREFS } from "@/lib/service-home-navigation";
import shared from "../basic/basic.module.css";
import DayFlow from "./DayFlow";
import HeroDevices from "./HeroDevices";
import KitchenCards from "./KitchenCards";
import StaffLines from "./StaffLines";
import Included from "./Included";
import styles from "./operations.module.css";

const { basic, alimtalkPerMessage } = serviceTierPricebook;

export default function OperationsPage() {
  return (
    <div className={`${shared.page} ${styles.page}`}>
      <section className={styles.hero} aria-labelledby="operations-title" data-hero-motion>
        <h1 id="operations-title">쓰던 태블릿으로 하는<br />주문·주방 관리</h1>
        <p className={shared.lead}>손님이 주문하면 카운터와 주방에 바로 떠요.</p>
        <HeroDevices />
      </section>
      <DayFlow />
      <p className={`${shared.note} ${styles.note}`}>주문서 인쇄에는 영수증 프린터가 필요해요. <br />알림톡은 한 건에 {alimtalkPerMessage}원이에요.{CARD_READER_READY ? null : <> <br />카드 리더기 바로 결제는 준비하고 있어요.</>}</p>
      <StaffLines />
      <section className={shared.section} aria-labelledby="operations-kitchen">
        <KitchenCards heading={<div className={shared.heading}><h2 id="operations-kitchen">“이거 누가 만들어요?”<br />묻지 않아도 돼요</h2></div>} />
      </section>
      <section className={shared.section} aria-labelledby="operations-price">
        <div className={`${shared.free} ${styles.free}`}>
          <div className={shared.freeCopy}>
            <h2 id="operations-price">메뉴판에 {won(basic.operations.openMember - basic.menu.openMember)}원만 더하면<br />여기까지 다 돼요</h2>
            <p>테이블이 늘어도 요금은 그대로예요.</p>
            <div className={shared.price}><b>한 달 {won(basic.operations.openMember)}원부터 쓸 수 있어요</b><span>오픈 멤버 가격 · 정가 {won(basic.operations.regular)}원</span><Link href="/pricing">요금 보기</Link></div>
          </div>
          <Included />
        </div>
      </section>
      <section className={shared.section} aria-labelledby="operations-menus">
        <div className={shared.heading}><h2 id="operations-menus">어떤 메뉴판에<br />붙여 쓸까요?</h2></div>
        <div className={shared.others}>
          <Link href={SERVICE_HOME_HREFS.basic} className={shared.card} data-other="basic"><div className={shared.cardCopy}><h3>베이직</h3><p>한 장에 다 보여주는 메뉴판</p></div><img src={`${DINING_ASSETS}other-basic.webp`} alt="" loading="lazy" decoding="async" /></Link>
          <Link href={SERVICE_HOME_HREFS.dining} className={shared.card} data-other="dining"><div className={shared.cardCopy}><h3>다이닝</h3><p>한 장씩 넘겨 보는 메뉴판</p></div><img src={`${BASIC_ASSETS}other-dining.webp`} alt="" loading="lazy" decoding="async" /></Link>
        </div>
      </section>
    </div>
  );
}
