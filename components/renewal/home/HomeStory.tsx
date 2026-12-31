/* eslint-disable @next/next/no-img-element -- Transparent device pictures layered on top of each other. */
import "../tokens.css";
import type { CSSProperties } from "react";
import Link from "next/link";
import { HOME_ASSETS, HOME_SERVICES, homePicture } from "@/lib/home-story";
import { SERVICE_HOME_SECTIONS } from "@/lib/service-home-navigation";
import HomeDeviceTurn from "./HomeDeviceTurn";
import HomeTemplateWall from "./HomeTemplateWall";
import HomeLookOptions from "./HomeLookOptions";
import HomeMenuFeatures from "./HomeMenuFeatures";
import HomeNear from "./HomeNear";
import HomeOpsFlow from "./HomeOpsFlow";
import styles from "./home.module.css";

/** Everything below the first screen of the home page (docs/home-page.md). */
export default function HomeStory() {
  return (
    <div className={styles.story}>
      <HomeNear />
      <HomeDeviceTurn />
      <section className={styles.section} aria-labelledby="home-services" data-home-section="services">
        <div className={styles.column}>
          <h2 id="home-services" className={styles.title}>아티메뉴는<br />세 가지예요</h2>
          <p className={styles.lead}>우리 매장에 맞는 메뉴판을 골라 쓰세요.</p>
          <div className={styles.services}>
            {HOME_SERVICES.map(({ id, name, lines }) => (
              <Link key={id} id={SERVICE_HOME_SECTIONS[id]} href={`/templates?plan=${id}`} className={styles.card} data-card={id}>
                <div className={styles.cardCopy}><h3 className={styles.cardTitle}>{name}</h3><p className={styles.cardText}>{lines[0]}<br />{lines[1]}</p></div>
                <div className={styles.serviceArt} aria-hidden="true">{[1, 2, 3].map(n => <img key={n} {...homePicture(`service-${id}-${n}`, 1400, 800)} alt="" loading="lazy" decoding="async" style={{ "--turn": n - 1 } as CSSProperties} />)}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section aria-labelledby="home-templates" data-home-section="templates">
        <HomeTemplateWall />
        <HomeLookOptions />
      </section>
      <HomeMenuFeatures />
      <HomeOpsFlow />
      <section className={styles.section} aria-labelledby="home-pos" data-home-section="pos">
        <div className={styles.column}>
          <div className={styles.pos}>
            <div><h2 id="home-pos" className={styles.cardTitle}>쓰던 태블릿이<br />포스기가 돼요</h2><p className={styles.cardText}>카드 단말기도 <br />쓰던 그대로 쓰세요.</p></div>
            <div className={styles.posArt} aria-hidden="true">{["card", "stand", "screen-2", "screen-3"].map(file => <img key={file} src={`${HOME_ASSETS}pos-${file}.webp`} alt="" loading="lazy" decoding="async" data-part={file} />)}</div>
          </div>
        </div>
      </section>
      <section className={styles.start} aria-labelledby="home-start" data-home-section="start">
        <p className={styles.lead}>주문과 주방까지 모두 열려 있어요</p>
        <h2 id="home-start">바꾸기 전에,<br />30일 먼저 써 보세요</h2>
        <Link href="/templates" className={styles.startButton}>30일 무료로 시작</Link>
        <small>사업자번호와 카드 등록이 필요해요. <br />30일 안에 해지하면 결제되지 않아요.</small>
      </section>
    </div>
  );
}
