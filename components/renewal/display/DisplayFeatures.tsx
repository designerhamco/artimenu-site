"use client";

import { useState, type Ref, type ReactNode } from "react";
import { Clock, Globe } from "@/app/components/ui/site-icon";
import { ADDRESS_SCENE, BOARD_SCENE, DISPLAY_ADDRESS, DISPLAY_ASSETS, DISPLAY_COLORS, DISPLAY_PASTED, nextSaleLeft, SALE_LEFT, saleClock, SOLD_SCENE } from "@/lib/display-page";
import shared from "../basic/basic.module.css";
import { AiCard, Card, FeatureCards, Shot } from "../basic/FeatureCards";
import { useOnScreen, useScene } from "../basic/useScene";
import { useTurns } from "../dining/DiningStrengths";
import Tv from "./Tv";
import styles from "./display.module.css";

const COLOR_PICTURES = DISPLAY_COLORS.map(([picture]) => picture);
/** The dimmed TV behind the part that is lifted out. */
const Back = () => <Tv className={styles.back} pictures={["screen-menu"]} />;

function AddressCard() {
  const scene = useScene(ADDRESS_SCENE), { k, typed } = scene.step;
  return (
    <Card title="TV에 띄우기" lines={["TV 인터넷 앱을 열고", "주소만 넣으면 돼요."]} scene={scene}>
      <div className={`${shared.lifted} ${styles.browser}`}>
        <div className={styles.address}><Globe size={20} />{k === "done" ? DISPLAY_ADDRESS : DISPLAY_ADDRESS.slice(0, typed)}</div>
        <div className={styles.view} data-on={k === "done" || undefined}><Shot src={`${DISPLAY_ASSETS}screen-split.webp`} /></div>
      </div>
    </Card>
  );
}

function SaleCard() {
  const [left, setLeft] = useState(SALE_LEFT);
  const ref = useOnScreen<HTMLDivElement>(() => {
    const timer = window.setInterval(() => setLeft(nextSaleLeft), 1000);
    return () => window.clearInterval(timer);
  });
  return (
    <Card title="기간 할인" lines={["정한 시간에만 할인하고", "남은 시간도 보여줘요."]}>
      <Back />
      <div ref={ref} className={`${shared.lifted} ${styles.item}`} style={{ top: -104 }}>
        <p>카푸치노<em>커피할인</em><s>5.0</s><strong>4.3</strong></p>
        <p className={styles.clock}><Clock size={20} />{saleClock(left)}</p>
      </div>
    </Card>
  );
}

function SoldCard() {
  const scene = useScene(SOLD_SCENE), sold = scene.step.k === "done" || undefined;
  return (
    <Card title="품절 표시" lines={["다 팔린 메뉴는", "스위치 하나로 표시해요."]} scene={scene}>
      <Back />
      <div className={`${shared.lifted} ${styles.item}`} style={{ top: -124 }}><p>오트 너티 라떼<em data-sold={sold ? "on" : "off"}>품절</em><span>6.5</span></p></div>
      <div className={`${shared.lifted} ${styles.switch}`}>품절<i data-on={sold} /></div>
    </Card>
  );
}

function ColorCard() {
  const { now, ref } = useTurns(DISPLAY_COLORS.length, 2600, 1);
  return (
    <Card title="색과 글꼴" lines={["우리 매장 분위기에 맞게", "색과 글꼴을 바꿔요."]}>
      <Tv className={styles.colored} pictures={COLOR_PICTURES} now={now} />
      <div ref={ref as Ref<HTMLDivElement>} className={`${shared.lifted} ${styles.swatches}`}>{DISPLAY_COLORS.map(([name, ground, ink], index) => <i key={name} data-on={index === now || undefined} style={{ background: `linear-gradient(135deg,${ground} 50%,${ink} 50%)` }} />)}</div>
    </Card>
  );
}

function BoardCard() {
  const scene = useScene(BOARD_SCENE);
  return (
    <Card title="픽업 대기판" lines={["다 된 번호를 누르면", "TV에 크게 띄워요."]} scene={scene}>
      <Tv className={styles.board} pictures={["board"]}><u data-off={scene.step.k === "done" || undefined} /></Tv>
      <div className={`${shared.lifted} ${styles.number}`}><b>103</b><span className={shared.action} data-hit={scene.step.hit}>대기판에 띄우기</span></div>
    </Card>
  );
}

export default function DisplayFeatures({ heading }: { heading: ReactNode }) {
  return (
    <FeatureCards count={6} heading={heading}>
      <AiCard pasted={DISPLAY_PASTED} back={<Back />}
        groups={[{ title: "커피", items: [["아메리카노", "4,500"], ["바닐라 빈 라떼", "5,500"]] }, { title: "베이커리", items: [["버터 스콘", "4,500"], ["바스크 치즈케이크", "7,200"]] }]} />
      <AddressCard />
      <SaleCard />
      <SoldCard />
      <ColorCard />
      <BoardCard />
    </FeatureCards>
  );
}
