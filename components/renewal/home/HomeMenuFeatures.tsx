/* eslint-disable @next/next/no-img-element -- Cropped captures of a real menu. */
import type { CSSProperties, ReactNode } from "react";
import { HOME_ASSETS, homePicture } from "@/lib/home-story";
import styles from "./home.module.css";

const shot = (name: string) => `${HOME_ASSETS}${name}.webp`;
const LANGUAGES = [["phone-ko", "한국어", 106, -434.6], ["phone-en", "English", 82, -435.6], ["phone-ja", "日本語", 88, -434.6], ["phone-zh", "中文", 65, -434.6]] as const;

/** The part of the phone picture that the card lifts out. */
function Crop({ file, height, width = 387.8, left = -13.9, top = -434.6 }: { file: string; height: number; width?: number; left?: number; top?: number }) {
  return <div className={styles.crop} style={{ height }}><img src={shot(file)} alt="" loading="lazy" decoding="async" style={{ width, left, top }} /></div>;
}

function Card({ title, lines, screens, phoneTop, popTop, tight = false, extra, children }: { title: string; lines: readonly [string, string]; screens: readonly string[]; phoneTop: number; popTop: number; tight?: boolean; extra?: ReactNode; children: ReactNode }) {
  return (
    <article className={styles.card} data-card="feature">
      <div className={styles.cardCopy}><h3 className={styles.cardTitle}>{title}</h3><p className={styles.cardText}>{lines[0]}<br />{lines[1]}</p></div>
      <div className={styles.featureWindow} aria-hidden="true">
        <div className={styles.featureScene} data-tight={tight || undefined}>
          <div className={styles.phone} style={{ top: phoneTop }}>
            <div>{screens.map((file, index) => <img key={file} {...(file.startsWith("phone-") ? homePicture(file, 1080, 640) : { src: shot(file) })} alt="" loading="lazy" decoding="async" className={screens.length > 1 ? styles.language : undefined} style={{ "--turn": index } as CSSProperties} />)}</div>
            <i />
          </div>
          <div className={styles.lifted} style={{ top: popTop }}>{children}</div>
          {extra}
        </div>
      </div>
    </article>
  );
}

export default function HomeMenuFeatures() {
  return (
    <section className={styles.section} aria-labelledby="home-features" data-home-section="features">
      <div className={styles.column}>
        <h2 id="home-features" className={styles.title}>메뉴판이<br />이런 것까지 해요</h2>
        <div className={styles.featureGrid}>
          <Card title="대표 영역" lines={["대표 사진과 상품을", "맨 앞에 크게 보여줘요."]} screens={["phone-cover"]} phoneTop={-320} popTop={-180} tight>
            <div className={styles.slides}>
              {[1, 2, 3].map((n, index) => <img key={n} src={shot(`cover-${n}`)} alt="" loading="lazy" decoding="async" style={{ "--turn": index } as CSSProperties} />)}
              <span>{[0, 1, 2].map(index => <svg key={index} width="14" height="14" viewBox="0 0 14 14" style={{ "--turn": index } as CSSProperties}><circle cx="7" cy="7" r="5" /><circle cx="7" cy="7" r="5" /><circle cx="7" cy="7" r="2.6" /></svg>)}</span>
            </div>
          </Card>
          <Card title="기간 할인" lines={["할인 가격과 남은 시간이", "저절로 보여요."]} screens={["phone-sale"]} phoneTop={-336} popTop={-75}><Crop file="phone-sale" height={109} /></Card>
          <Card title="4개 언어" lines={["외국인 손님도", "자기 말로 골라요."]} screens={LANGUAGES.map(([file]) => file)} phoneTop={-362} popTop={-99}
            extra={<div className={styles.languageNames}>{LANGUAGES.map(([file, name], index) => <span key={file}>{name}<b className={styles.language} style={{ "--turn": index } as CSSProperties}>{name}</b></span>)}</div>}>
            <div className={styles.languageCrops}>{LANGUAGES.map(([file, , height, top], index) => <div key={file} className={styles.language} style={{ "--turn": index } as CSSProperties}><Crop file={file} height={height} top={top} /></div>)}</div>
          </Card>
          <Card title="광고" lines={["신메뉴와 이벤트를", "먼저 보여줘요."]} screens={["phone-ko"]} phoneTop={-316} popTop={-180} tight>
            <div className={styles.advert}><img src={shot("ad")} alt="" loading="lazy" decoding="async" /><b>새로 나왔어요<br />리얼 맛차 라떼</b></div>
          </Card>
          <Card title="위젯" lines={["매장 소식을 사진과 함께", "메뉴 사이에 넣어요."]} screens={["phone-widget"]} phoneTop={-494} popTop={-117}><Crop file="phone-widget" height={193} width={410.5} left={-25.3} top={-620.2} /></Card>
          <Card title="안내사항" lines={["와이파이도 인스타도", "한곳에 적어 두세요."]} screens={["phone-notice"]} phoneTop={-542} popTop={-61}><Crop file="phone-notice" height={83} width={557.1} left={-168.6} top={-1164.3} /></Card>
        </div>
      </div>
    </section>
  );
}
