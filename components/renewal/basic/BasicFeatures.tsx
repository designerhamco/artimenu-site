"use client";

import type { ReactNode } from "react";
import { BASIC_ASSETS, BASIC_ORDER, BASIC_PASTED, ORDER_SCENE, orderTotal, won } from "@/lib/basic-page";
import { HOME_ASSETS } from "@/lib/home-story";
import { AiCard, CallCard, Card, Crop, FeatureCards, Phone, PhotoCard, QrCard, Shot } from "./FeatureCards";
import { useScene } from "./useScene";
import styles from "./basic.module.css";

const basic = (name: string) => `${BASIC_ASSETS}${name}.webp`;
const home = (name: string) => `${HOME_ASSETS}${name}.webp`;

function OrderCard() {
  const scene = useScene(ORDER_SCENE), { k, hit, typed } = scene.step, picked = Number(k);
  return (
    <Card title="주문" lines={["앉은 자리에서", "옵션까지 골라 주문해요."]} scene={scene}>
      <Phone top={-440}><Shot src={basic("phone-order")} /></Phone>
      <div className={styles.lifted} style={{ top: -128 }}>
        <p className={styles.sheetTitle}>{BASIC_ORDER.name}<small>{won(BASIC_ORDER.price)}원</small></p>
        {BASIC_ORDER.options.map(([name, price], index) => <span key={name} className={styles.choice} data-filled data-on={index < picked || undefined} data-hit={(hit && !typed && index === picked - 1) || undefined}>{name}<em>+{won(price)}원</em></span>)}
        <span className={styles.action} data-hit={(hit && typed) || undefined}>{won(orderTotal(picked))}원 · 장바구니 담기</span>
      </div>
    </Card>
  );
}

export default function BasicFeatures({ heading }: { heading: ReactNode }) {
  return (
    <FeatureCards count={8} heading={heading}>
      <AiCard pasted={BASIC_PASTED} more={"레몬에이드 5,500원\n크루아상 4,200원\n소금빵 3,500원\n초코 쿠키 3,000원\n자몽티 5,800원"}
        groups={[{ title: "커피", items: [["아메리카노", "4,500"], ["카페라떼", "5,000"]] }, { title: "디저트", items: [["바스크 치즈케이크", "6,500"], ["티라미수", "7,000"]] }]} />
      <QrCard menu="리얼 맛차" shot={basic("look-matcha")} />
      <Card title="대표 영역" lines={["오늘 팔고 싶은 메뉴를", "맨 앞에 크게 보여줘요."]} tight>
        <Phone top={-320}><Shot src={basic("look-matcha")} /></Phone>
        <div className={`${styles.lifted} ${styles.slides}`}>{[1, 2, 3].map(n => <Shot key={n} src={home(`cover-${n}`)} />)}</div>
      </Card>
      <PhotoCard list={basic("list-loop")} listTop={-10} crop={{ height: 186, top: -302 }} tap={[28, 22]} picture={basic("bagel")} name="에그 햄치즈 베이글" />
      <Card title="가격과 할인" lines={["할인은 남은 시간까지", "HOT과 ICE는 나란히 보여요."]}>
        <Phone top={-336}><Shot src={home("phone-sale")} /></Phone>
        <div className={styles.lifted} style={{ top: -138, paddingBlock: 16 }}><Crop src={home("phone-sale")} height={106} top={-436} /></div>
        <div className={styles.lifted} style={{ top: 18, paddingBlock: 16 }}><Crop src={basic("options-matcha")} height={112} top={-3} /></div>
      </Card>
      <Card title="광고와 위젯" lines={["새 소식을 팝업으로 띄우고", "메뉴 사이에도 넣어요."]}>
        <Phone top={-494}><Shot src={home("phone-widget")} /></Phone>
        <div className={`${styles.lifted} ${styles.advert}`}><Shot src={home("ad")} /></div>
        <div className={`${styles.lifted} ${styles.widget}`}><div className={styles.crop}><Shot src={home("phone-widget")} /></div><b>텀블러 할인</b><p>가져오시면 500원 할인해 드려요.</p></div>
      </Card>
      <CallCard shot={basic("phone-call")} choices={["물 요청", "식기 요청", "계산 요청"]} />
      <OrderCard />
    </FeatureCards>
  );
}
