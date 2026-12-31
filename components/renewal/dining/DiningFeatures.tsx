"use client";

import type { ReactNode } from "react";
import { won } from "@/lib/basic-page";
import { DINING_ASSETS, DINING_PASTED, DINING_POURS, POUR_SCENE } from "@/lib/dining-page";
import shared from "../basic/basic.module.css";
import { AiCard, CallCard, Card, FeatureCards, Phone, PhotoCard, QrCard, Shot } from "../basic/FeatureCards";
import { useScene } from "../basic/useScene";

const dining = (name: string) => `${DINING_ASSETS}${name}.webp`;

function OrderCard() {
  const scene = useScene(POUR_SCENE), { k, hit, typed } = scene.step, picked = Number(k);
  return (
    <Card title="주문" lines={["앉은 자리에서", "잔과 병까지 골라 주문해요."]} scene={scene}>
      <Phone top={-300}><Shot src={dining("phone-3")} /></Phone>
      <div className={shared.lifted} style={{ top: -128 }}>
        <p className={shared.sheetTitle}>샤르도네</p>
        {DINING_POURS.map(([name, price], index) => <span key={name} className={shared.choice} data-filled data-on={index === picked || undefined} data-hit={(hit && !typed && index === picked) || undefined}>{name}<em>{won(price)}원</em></span>)}
        <span className={shared.action} data-hit={(hit && typed) || undefined}>{won(DINING_POURS[picked][1])}원 · 장바구니 담기</span>
      </div>
    </Card>
  );
}

export default function DiningFeatures({ heading }: { heading: ReactNode }) {
  return (
    <FeatureCards count={6} heading={heading}>
      <AiCard pasted={DINING_PASTED} more={"양갈비 52,000원\n해산물 플래터 68,000원\n샤퀴테리 보드 42,000원\n제철 과일 24,000원\n치즈 플레이트 32,000원"}
        groups={[{ title: "전채", items: [["관자와 시금치", "32,000"], ["랍스터 비스크", "28,000"]] }, { title: "메인", items: [["제주 옥돔", "52,000"], ["한우 안심", "78,000"]] }]} />
      <QrCard menu="오브 테이블" shot={dining("phone-2")} />
      <PhotoCard list={dining("list-photo")} listTop={0} crop={{ height: 200, top: -256 }} tap={[44, 50]} picture={dining("dish")} name="관자와 시금치" />
      <Card title="광고와 위젯" lines={["새 소식을 팝업으로 띄우고", "메뉴 사이에도 넣어요."]}>
        <Phone top={-330}><Shot src={dining("phone-2")} /></Phone>
        <div className={`${shared.lifted} ${shared.advert}`}><Shot src={dining("advert")} /></div>
        <div className={`${shared.lifted} ${shared.widget}`}><Shot src={dining("widget")} style={{ display: "block", width: "100%", height: 80, objectFit: "cover" }} /><b>디너 코스 예약</b><p>하루 전까지 예약해 주세요.</p></div>
      </Card>
      <CallCard shot={dining("phone-call")} choices={["와인 문의", "주문 요청", "계산 요청"]} />
      <OrderCard />
    </FeatureCards>
  );
}
