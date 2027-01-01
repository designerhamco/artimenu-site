"use client";

import { useId, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { amButtonClass, AmNotice } from "@/components/renewal";
import { StCard, StChip } from "@/components/renewal/AmSt";
import { Check } from "@/app/components/ui/site-icon";
import { CARD_TERMINAL_ART } from "@/components/renewal/CardTerminalArt";
import { useNativeCardTerminal } from "@/components/mypage/useNativeCardTerminal";
import { useWindowsConnector } from "@/components/mypage/useWindowsConnector";
import { NATIVE_PRINTER_CHANGED_EVENT, nativePlatform, openNativeCardTerminalSettings } from "@/lib/native-app";
import { setWindowsConnectorEnabled, WINDOWS_CONNECTOR_DOWNLOAD, WINDOWS_CONNECTOR_EVENT } from "@/lib/windows-connector";
import {
  CARD_PAYMENT_PROVIDERS, CARD_TERMINAL_KIND_EVENT, CARD_TERMINAL_KINDS, cardTerminalSteps, currentCardTerminalStep, defaultCardTerminalKind, saveCardTerminalKind, storedCardTerminalKind,
  type CardTerminalDevice, type CardTerminalKind, type CardTerminalStepId,
} from "@/lib/card-terminal-setup";

const ILLUSTRATIONS = CARD_TERMINAL_ART;

const KINDS: Record<CardTerminalKind, { name: string; short: string; detail: string; need: string }> = {
  standalone: { name: "따로 쓰는 카드 단말기", short: "따로 쓰는 단말기", detail: "인터넷선·전화선에 꽂힌 일반 단말기", need: "연결 없이 바로 써요" },
  pc: { name: "PC에 꽂은 카드 리더기", short: "PC에 꽂은 리더기", detail: "USB 서명패드·리더기 (윈도우 PC)", need: "윈도우 연결 프로그램" },
  bluetooth: { name: "태블릿·휴대폰 + 블루투스 리더기", short: "블루투스 리더기", detail: "안드로이드 기기에 무선으로 연결", need: "아티메뉴 앱 (안드로이드)" },
  terminal: { name: "화면 달린 결제 단말기", short: "화면 달린 단말기", detail: "영수증까지 나오는 안드로이드 단말기", need: "아티메뉴 앱 (안드로이드)" },
};

function useCardTerminalDevice(): CardTerminalDevice & { inApp: boolean } {
  const card = useNativeCardTerminal();
  const connector = useWindowsConnector();
  const platform = useSyncExternalStore(subscribePlatform, nativePlatform, () => null);
  return { platform, inApp: card.inApp, windowsBrowser: connector.windows, connector: connector.status, canConnect: card.canConnect, terminal: card.terminal };
}

function listen(events: string[]) {
  return (change: () => void) => {
    for (const name of events) window.addEventListener(name, change);
    return () => { for (const name of events) window.removeEventListener(name, change); };
  };
}
const subscribePlatform = listen([NATIVE_PRINTER_CHANGED_EVENT, WINDOWS_CONNECTOR_EVENT]);
const subscribeKind = listen([CARD_TERMINAL_KIND_EVENT, "storage"]);
const subscribeNarrow = (change: () => void) => {
  const query = window.matchMedia("(max-width: 767px)");
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};

function deviceLine(device: CardTerminalDevice & { inApp: boolean }): string {
  if (device.platform === "android") return "아티메뉴 앱";
  if (device.platform === "windows") return "윈도우 PC · 연결 프로그램 연결됨";
  if (device.windowsBrowser) return "윈도우 PC · 연결 프로그램 없음";
  return "이 브라우저";
}

/**
 * 설정 › 결제 › 카드 단말기 연결 (2026-12-17, canvas CardTerminal · CardTerminalMobile): asks which card terminal the
 * store uses, then shows only that kind's steps with what this device already has. ① needs nothing; ②–④ need a VAN
 * contract and send the counter's 카드 결제 to the terminal once connected.
 */
export default function CardTerminalSetup() {
  const id = useId();
  const device = useCardTerminalDevice();
  const stored = useSyncExternalStore(subscribeKind, storedCardTerminalKind, () => null);
  const [unsaved, setUnsaved] = useState<CardTerminalKind | null>(null);
  const chosen = unsaved ?? stored ?? defaultCardTerminalKind(device.platform);
  const steps = cardTerminalSteps(chosen, device);
  const current = currentCardTerminalStep(steps);
  const doneCount = steps.filter(step => step.done).length;
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia("(max-width: 767px)").matches, () => false);

  // A browser that refuses storage keeps the pick in memory until a reload.
  const pick = (next: CardTerminalKind) => setUnsaved(saveCardTerminalKind(next) ? null : next);

  return <div className="am-st-prepay" data-compact>
    <div className="am-st-prepay-main">
      <StCard title="카드 단말기 연결" meta={device.terminal
        ? <StChip tone="success">{device.terminal.testMode ? "시험 중" : "연결됨"} · {device.terminal.name}</StChip>
        : <span className="am-st-muted am-st-nt-meta">이 브라우저에 저장</span>}>
        <div className="am-st-ct">
          <p className="am-st-ct-lead">카운터에서 ‘카드’로 결제할 때 금액이 단말기로 바로 넘어가게 해요. 연결하지 않아도 단말기에 금액을 직접 입력해 결제하고 ‘결제했어요’로 기록할 수 있어요.</p>
          <div className="am-st-ct-device"><b>이 기기</b><span>{deviceLine(device)}</span>
            <span className="am-st-ct-dot" data-tone={device.terminal ? "success" : "neutral"}>{device.terminal ? `단말기 ${device.terminal.name}` : "단말기 없음"}</span>
          </div>
          <p className="am-st-ct-q" id={`${id}-q`}>어떤 카드 단말기를 쓰세요?</p>
          <div className="am-st-ct-picks" role="radiogroup" aria-labelledby={`${id}-q`}>
            {CARD_TERMINAL_KINDS.map(value => {
              const copy = KINDS[value];
              const on = chosen === value;
              return <button key={value} type="button" role="radio" aria-checked={on} className="am-st-ct-pick" data-on={on || undefined} onClick={() => pick(value)}>
                {value === "standalone" ? <span className="am-st-ct-tag">대부분 매장</span> : null}
                {on ? <span className="am-st-ct-check" aria-hidden="true"><Check /></span> : null}
                <span className="am-st-ct-ill" aria-hidden="true">{ILLUSTRATIONS[value]}</span>
                <b>{narrow ? copy.short : copy.name}</b>
                <small>{copy.detail}</small>
                <span className="am-st-ct-need" data-tone={value === "standalone" ? "success" : undefined}>{copy.need}</span>
              </button>;
            })}
          </div>
          <p className="am-st-ct-guide"><Link href="/guides#basic-card" target="_blank" rel="noopener" className="am-st-ct-link">이용가이드 · 카드 단말기로 결제하기<span className="sr-only"> (새 창)</span></Link> ↗</p>
          {unsaved !== null ? <AmNotice tone="warning" role="status">이 브라우저가 저장을 막고 있어요. 새로고침하면 처음 설정으로 돌아가요.</AmNotice> : null}
        </div>
      </StCard>

      {chosen === "standalone" ? <StCard title="따로 쓰는 카드 단말기" meta={<StChip tone="success">지금 바로 써요</StChip>}>
        <ol className="am-st-ct-steps" data-plain>
          <Step n={1} state="plain" title="카운터에서 결제하기 → ‘카드’를 골라요" />
          <Step n={2} state="plain" title="단말기에 금액을 직접 입력하고 카드를 꽂아요" />
          <Step n={3} state="plain" title="승인되면 ‘결제했어요’를 눌러 기록해요">영수증의 승인번호를 적어 두면 나중에 환불할 때 편해요.</Step>
        </ol>
        <AmNotice tone="info">단말기 회사나 결제사와 상관없이 쓸 수 있어요. 나중에 아티메뉴와 연결되는 결제사로 바꾸면 금액 입력을 없앨 수 있어요.</AmNotice>
      </StCard>
      : <StCard title={`${KINDS[chosen].name} 연결하기`} meta={<StChip tone={device.terminal ? "success" : "accent"}>{steps.length}단계 중 {device.terminal ? `${doneCount}단계 완료` : `${Math.max(1, steps.findIndex(step => step.id === current) + 1)}단계`}</StChip>}>
        <ol className="am-st-ct-steps">
          {steps.map((step, index) => <Step key={step.id} n={index + 1} state={step.done ? "done" : step.id === current ? "now" : "todo"}
            title={stepTitle(chosen, step.id)} action={stepAction(chosen, step.id, device, step.id === current)}>{stepDetail(chosen, step.id, device)}</Step>)}
        </ol>
        <ProviderList />
        <AmNotice tone="warning">결제사와 계약 전이거나 아티메뉴와 아직 연결되지 않은 결제사라면, ‘따로 쓰는 카드 단말기’처럼 금액을 직접 입력하고 ‘결제했어요’로 기록하면 돼요.</AmNotice>
      </StCard>}
    </div>
  </div>;
}

const PROVIDER_STATE = { ready: "연결돼요", preparing: "준비 중", planned: "예정" } as const;

/** Which VANs ArtiMenu talks to; the reader model follows the VAN, so the store only needs to know its VAN. */
function ProviderList() {
  return <div className="am-st-ct-prov">
    <p className="am-st-ct-prov-head"><b>연결되는 결제사</b><span>결제사마다 연결해요. 그 결제사가 인증한 단말기·리더기면 모델과 상관없이 써요.</span></p>
    <ul className="am-st-ct-prov-list">
      {CARD_PAYMENT_PROVIDERS.map(provider => <li key={provider.id} data-state={provider.state}>
        <span>{provider.name}</span><span className="am-st-ct-dot" data-tone={provider.state === "ready" ? "success" : provider.state === "preparing" ? "accent" : "neutral"}>{PROVIDER_STATE[provider.state]}</span>
      </li>)}
    </ul>
    <p className="am-st-ct-prov-foot">목록에 없거나 예정인 결제사를 쓰고 있다면 <Link href="/mypage/inquiries" className="am-st-ct-link">1:1 문의</Link>로 알려 주세요. 많이 쓰는 결제사부터 연결해요.</p>
  </div>;
}

function Step({ n, state, title, action, children }: { n: number; state: "done" | "now" | "todo" | "plain"; title: string; action?: ReactNode; children?: ReactNode }) {
  return <li className="am-st-ct-step" data-state={state}>
    <span className="am-st-ct-num" aria-hidden="true">{state === "done" ? <Check /> : n}</span>
    <div className="am-st-ct-copy"><b>{title}{state === "done" ? <span className="sr-only">(완료)</span> : null}</b>{children ? <p>{children}</p> : null}</div>
    {action ? <div className="am-st-ct-act">{action}</div> : null}
  </li>;
}

function stepTitle(kind: CardTerminalKind, step: CardTerminalStepId): string {
  switch (step) {
    case "contract": return "결제사(VAN)와 계약해요";
    case "connector": return "아티메뉴 연결 프로그램을 설치해요";
    case "pcTerminal": return "결제사 PC 프로그램을 깔고 리더기를 꽂아요";
    case "vanApp": return kind === "terminal" ? "결제사에 아티메뉴 앱 설치를 요청해요" : "결제사 앱에 리더기를 연결해요";
    case "app": return "아티메뉴 앱을 열고 로그인해요";
    case "appTerminal": return "앱에서 결제 앱을 골라요";
    case "test": return "시험 결제를 해요";
  }
}

function stepDetail(kind: CardTerminalKind, step: CardTerminalStepId, device: CardTerminalDevice): ReactNode {
  switch (step) {
    case "contract": return "이미 단말기를 쓰고 있다면 그 결제사와 계약돼 있어요. 아래 ‘연결되는 결제사’에 있는지 확인해 주세요.";
    case "connector": return device.connector === "connected" ? "이 PC에서 연결 프로그램이 켜져 있어요. 윈도우를 켤 때 같이 켜지고, 영수증 프린터도 이 프로그램으로 연결돼요."
      : device.windowsBrowser ? "이 PC에 한 번만 깔면 윈도우를 켤 때 같이 켜져요. 받을 때 ‘유지’를, 실행할 때 ‘추가 정보 → 실행’을 눌러 주세요. 설치한 뒤 설정 › 이 기기 › 인쇄에서 연결 프로그램을 켜요."
      : "카드 리더기를 꽂을 윈도우 PC에서 이 화면을 열어 설치해요.";
    case "pcTerminal": return device.platform === "windows" && device.terminal ? `${device.terminal.name}${device.terminal.testMode ? " (시험 중)" : ""}로 연결돼 있어요.`
      : "결제사가 보내 준 PC 프로그램을 깔고 리더기를 USB로 꽂아요. 그다음 연결 프로그램 설정에서 결제사를 골라요.";
    case "vanApp": return kind === "terminal" ? "결제사에 “아티메뉴 앱을 이 단말기에 설치하고 싶다”고 알려 주세요. 결제사가 미리 넣어 주기도 해요."
      : "기기에 결제사 앱을 깔고, 결제사 앱에서 블루투스 리더기를 찾아 연결해요. 리더기 전원을 켜 두세요.";
    case "app": return device.platform === "android" ? "지금 아티메뉴 앱으로 보고 있어요."
      : kind === "terminal" ? "단말기에서 ‘아티메뉴’ 앱을 열고 매장 계정으로 로그인해요. 아티메뉴 앱은 출시 준비 중이에요."
      : "태블릿·휴대폰에 아티메뉴 앱을 깔고 매장 계정으로 로그인해요. 아티메뉴 앱은 출시 준비 중이에요.";
    case "appTerminal": return device.platform === "android" && device.terminal ? `${device.terminal.name}${device.terminal.testMode ? " (시험 중)" : ""}로 연결돼 있어요.`
      : "앱의 결제 연결 설정에서 이 기기의 결제 앱을 고르면, 카운터의 ‘카드’ 결제가 그 앱으로 넘어가요.";
    case "test": return "카운터에서 1,004원짜리 주문을 카드로 결제하고, 승인번호가 돌아오는지 본 뒤 ‘환불 후 취소’로 되돌려요.";
  }
}

function stepAction(kind: CardTerminalKind, step: CardTerminalStepId, device: CardTerminalDevice, now: boolean): ReactNode {
  const variant = now ? "primary" : "outline";
  if (step === "connector" && device.connector !== "connected" && device.windowsBrowser && WINDOWS_CONNECTOR_DOWNLOAD) {
    return <>
      <a className={amButtonClass({ variant, size: "sm" })} href={WINDOWS_CONNECTOR_DOWNLOAD} download>프로그램 받기</a>
      {device.connector === "off" ? <button type="button" className={amButtonClass({ variant: "outline", size: "sm" })} onClick={() => setWindowsConnectorEnabled(true)}>설치했어요</button> : null}
    </>;
  }
  if ((step === "pcTerminal" && device.platform === "windows") || (step === "appTerminal" && device.platform === "android")) {
    return device.canConnect
      ? <button type="button" className={amButtonClass({ variant: device.terminal ? "outline" : variant, size: "sm" })} onClick={openNativeCardTerminalSettings}>{device.terminal ? "연결 바꾸기" : kind === "pc" ? "연결 프로그램 열기" : "결제 연결 설정"}</button>
      : <span className="am-st-muted am-st-ct-hint">{kind === "pc" ? "연결 프로그램을 새 버전으로 바꿔 주세요" : "앱을 새 버전으로 바꿔 주세요"}</span>;
  }
  return null;
}
