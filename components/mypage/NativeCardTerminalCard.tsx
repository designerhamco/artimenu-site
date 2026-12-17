"use client";

import { amButtonClass } from "@/components/renewal";
import { StCard, StChip, StRow } from "@/components/renewal/AmSt";
import { useNativeCardTerminal } from "@/components/mypage/useNativeCardTerminal";
import { nativePlatform, openNativeCardTerminalSettings } from "@/lib/native-app";

/**
 * 후결제 설정, inside the ArtiMenu Android app only: the payment app (VAN, 앱투앱) the counter's 결제하기 sends card
 * payments to. Outside the app, or in an app without 카드 결제 연결, nothing is shown.
 */
export default function NativeCardTerminalCard() {
  const { canConnect, terminal } = useNativeCardTerminal();
  if (!canConnect) return null;
  const windows = nativePlatform() === "windows";
  return (
    <StCard flush title={windows ? "카드 결제 연결 (윈도우 연결 프로그램)" : "카드 결제 연결 (아티메뉴 앱)"} meta={terminal ? <StChip>{terminal.testMode ? "시험 중" : "연결됨"}</StChip> : undefined}>
      <StRow label={terminal ? terminal.name : "아직 연결하지 않았어요"}
        description={terminal
          ? `카운터 결제 창에서 카드를 고르면 이 ${windows ? "카드 단말기" : "결제 앱"}로 결제하고, 승인되면 결제 완료로 기록해요`
          : windows ? "결제사(VAN)와 계약한 뒤 연결 프로그램에서 결제사를 골라 연결해요" : "결제사(VAN)와 계약한 뒤 이 기기에 결제 앱을 깔고 연결해요"}>
        <button type="button" className={amButtonClass({ size: "sm" })} onClick={openNativeCardTerminalSettings}>결제 연결 설정</button>
      </StRow>
    </StCard>
  );
}
