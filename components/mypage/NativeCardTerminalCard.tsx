"use client";

import { amButtonClass } from "@/components/renewal";
import { AmOpsCard, AmOpsChip, AmOpsSettingRow } from "@/components/renewal/AmOps";
import { useNativeCardTerminal } from "@/components/mypage/useNativeCardTerminal";
import { openNativeCardTerminalSettings } from "@/lib/native-app";

/**
 * 후결제 설정, inside the ArtiMenu Android app only: the payment app (VAN, 앱투앱) the counter's 결제하기 sends card
 * payments to. Outside the app, or in an app without 카드 결제 연결, nothing is shown.
 */
export default function NativeCardTerminalCard() {
  const { canConnect, terminal } = useNativeCardTerminal();
  if (!canConnect) return null;
  return (
    <AmOpsCard flush title="카드 결제 연결 (아티메뉴 앱)" meta={terminal ? <AmOpsChip>{terminal.testMode ? "시험 중" : "연결됨"}</AmOpsChip> : undefined}>
      <AmOpsSettingRow label={terminal ? terminal.name : "아직 연결하지 않았어요"}
        description={terminal
          ? "카운터 결제 창에서 카드를 고르면 이 결제 앱으로 결제하고, 승인되면 결제 완료로 기록해요"
          : "결제사(VAN)와 계약한 뒤 이 기기에 결제 앱을 깔고 연결해요"}>
        <button type="button" className={amButtonClass({ size: "sm" })} onClick={openNativeCardTerminalSettings}>결제 연결 설정</button>
      </AmOpsSettingRow>
    </AmOpsCard>
  );
}
