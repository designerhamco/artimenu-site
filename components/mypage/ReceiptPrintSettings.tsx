"use client";

import { useId, useState, useSyncExternalStore, type ReactNode } from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { Check, PrinterFill } from "@/app/components/ui/site-icon";
import { ChevronDown } from "@/app/components/ui/site-arrow";
import { amButtonClass, AmNotice } from "@/components/renewal";
import { StCard } from "@/components/renewal/AmSt";
import { useNativePrinter, useReceiptPrint } from "@/components/mypage/useReceiptPrint";
import { openNativePrinterSettings } from "@/lib/native-app";
import { setWindowsConnectorEnabled, WINDOWS_CONNECTOR_DOWNLOAD } from "@/lib/windows-connector";
import { useWindowsConnector } from "@/components/mypage/useWindowsConnector";
import ReceiptPrintSheet, { useAutoPrintSince, useReceiptPaper, type ReceiptPrintEntry } from "@/components/mypage/ReceiptPrintSheet";
import { RECEIPT_PAPERS, saveAutoPrint, saveReceiptPaper } from "@/lib/receipt-paper";
import { buildKitchenShortcutScript, KITCHEN_SHORTCUT_FILE_NAME, kitchenShortcutUrl } from "@/lib/kitchen-shortcut";

const CONNECTION_LABELS = { usb: "USB", bluetooth: "블루투스", network: "네트워크", windows: "윈도우 프린터" } as const;

const CONNECTOR_LINES = {
  off: "PC에 아티메뉴 연결 프로그램을 설치하고 켜면 인쇄 창 없이 영수증 프린터로 바로 인쇄하고, 카드 단말기도 연결할 수 있어요",
  checking: "PC의 연결 프로그램을 찾는 중이에요",
  connected: "연결됨",
  unreachable: "연결 프로그램이 응답하지 않아요. PC에서 ‘아티메뉴 연결 프로그램’을 켜 주세요. 브라우저가 ‘이 기기의 다른 앱 접근’을 물으면 허용해 주세요",
} as const;

/** A made-up order for 시험 인쇄: long enough to show wrapping, options, a request and the total. */
function sampleReceipt(menuSiteName: string): ReceiptPrintEntry {
  return {
    key: "receipt-test",
    menuSiteName,
    order: {
      orderNumber: 1024,
      tableLabel: "시험 인쇄",
      createdAt: new Date().toISOString(),
      status: "accepted",
      paymentStatus: "unpaid",
      totalAmount: 23500,
      requestText: "포크 2개 주세요",
      items: [
        { id: "a", name: "아메리카노", quantity: 2, lineTotal: 9000, options: [{ groupName: "온도", valueName: "아이스" }] },
        { id: "b", name: "바닐라빈 크림 라떼 (오틀리 변경 가능)", quantity: 1, lineTotal: 6500, options: [{ groupName: "우유", valueName: "오트" }, { groupName: "샷", valueName: "1샷 추가" }] },
        { id: "c", name: "레몬 파운드케이크", quantity: 1, lineTotal: 8000, options: [] },
      ],
    },
  };
}

/**
 * 인쇄 (이 기기): which receipt roll this browser's printer takes (80mm / 58mm) and a test print. Applied at once
 * and kept only in this browser, like 알림 · 소리; every 청구서 · 영수증 · 주방 주문표 print on this device follows it.
 */
function downloadKitchenShortcut(kitchenPath: string, paper: "80" | "58") {
  const script = buildKitchenShortcutScript(kitchenShortcutUrl(window.location.origin, kitchenPath, paper));
  const href = URL.createObjectURL(new Blob([script], { type: "application/octet-stream" }));
  const link = document.createElement("a");
  link.href = href;
  link.download = KITCHEN_SHORTCUT_FILE_NAME;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}

const PRINT_DIALOG_ONLY_KEY = "artimenu:print-dialog-only";

const PRINT_DIALOG_ONLY_EVENT = "artimenu-print-dialog-only";

function readDialogOnly(): boolean {
  try { return window.localStorage.getItem(PRINT_DIALOG_ONLY_KEY) === "1"; } catch { return false; }
}

function subscribeDialogOnly(change: () => void) {
  window.addEventListener(PRINT_DIALOG_ONLY_EVENT, change);
  return () => window.removeEventListener(PRINT_DIALOG_ONLY_EVENT, change);
}

function saveDialogOnly(on: boolean) {
  try { if (on) window.localStorage.setItem(PRINT_DIALOG_ONLY_KEY, "1"); else window.localStorage.removeItem(PRINT_DIALOG_ONLY_KEY); } catch { /* not kept */ }
  window.dispatchEvent(new Event(PRINT_DIALOG_ONLY_EVENT));
}

/**
 * 인쇄 방법 (2026-12-17, canvas CardTerminal 04; user: "영수증 프린터는 … 다시 생각해줘"): nothing to choose, because
 * the device decides how it can print. Only this device's box is shown: the app or connector printer, the Windows
 * connector steps (or 인쇄 창 when the person said so), or the 인쇄 창 note for other computers.
 */
function PrintMethod({ native, connector, connectorSwitch }: {
  native: ReturnType<typeof useNativePrinter>;
  connector: ReturnType<typeof useWindowsConnector>;
  connectorSwitch: ReactNode;
}) {
  const dialogOnly = useSyncExternalStore(subscribeDialogOnly, readDialogOnly, () => false);
  const choose = saveDialogOnly;

  if (native.inApp) {
    const windows = native.platform === "windows";
    return <section className="am-st-pm" aria-label="인쇄 방법">
      <div className="am-st-pm-head"><b>{windows ? "윈도우 PC · 연결 프로그램" : "아티메뉴 앱"}</b>
        <span className="am-st-ct-dot" data-tone={native.printer ? "success" : undefined}>{native.printer ? "인쇄 창 없이 바로" : "프린터를 골라 주세요"}</span>
        {windows ? connectorSwitch : null}
      </div>
      <div className="am-st-nt-row" data-first>
        <b>프린터<small>{native.printer ? `${native.printer.name} · ${CONNECTION_LABELS[native.printer.connection]}` : "아직 고르지 않았어요. 고르기 전에는 인쇄 창으로 인쇄해요"}</small></b>
        <button type="button" className={amButtonClass({ variant: "outline", size: "sm" })} onClick={openNativePrinterSettings}>{native.printer ? "프린터 바꾸기" : "프린터 고르기"}</button>
      </div>
    </section>;
  }
  if (connector.windows || connector.enabled) {
    if (dialogOnly && !connector.enabled) return <section className="am-st-pm" aria-label="인쇄 방법">
      <div className="am-st-pm-head"><b>윈도우 PC · 인쇄 창</b><span className="am-st-ct-dot">인쇄할 때마다 창이 떠요</span></div>
      <p>창에서 영수증 프린터를 고르고 ‘인쇄’를 눌러요. <button type="button" className="am-st-ct-link" onClick={() => choose(false)}>연결 프로그램 쓰기</button></p>
    </section>;
    const status = connector.status;
    return <section className="am-st-pm" aria-label="인쇄 방법">
      <div className="am-st-pm-head"><b>윈도우 PC</b>
        <span className="am-st-ct-dot" data-tone={status === "connected" ? "success" : undefined}>{status === "checking" ? "연결 프로그램 찾는 중" : status === "unreachable" ? "연결 프로그램이 응답하지 않아요" : "연결 프로그램 없음"}</span>
      </div>
      <p>{status === "unreachable" ? CONNECTOR_LINES.unreachable : "지금은 인쇄할 때마다 인쇄 창이 떠요. 연결 프로그램을 깔면 주문이 들어오자마자 창 없이 바로 나와요."}</p>
      <ol className="am-st-ct-steps">
        <li className="am-st-ct-step" data-state={connector.enabled ? "done" : "now"}>
          <span className="am-st-ct-num" aria-hidden="true">{connector.enabled ? <Check /> : 1}</span>
          <div className="am-st-ct-copy"><b>연결 프로그램 받기 <span className="am-st-muted">(추천)</span></b>
            <p>받아서 두 번 누르면 끝이에요. 받을 때 ‘흔히 다운로드되지 않는 파일’이 뜨면 ‘유지’를, 실행할 때 ‘Windows의 PC 보호’가 뜨면 ‘추가 정보 → 실행’을 눌러 주세요. 시범 버전이에요.</p></div>
          {WINDOWS_CONNECTOR_DOWNLOAD ? <div className="am-st-ct-act"><a className={amButtonClass({ variant: connector.enabled ? "outline" : "primary", size: "sm" })} href={WINDOWS_CONNECTOR_DOWNLOAD} download>프로그램 받기</a></div> : null}
        </li>
        <li className="am-st-ct-step" data-state={connector.enabled ? "now" : "todo"}>
          <span className="am-st-ct-num" aria-hidden="true">2</span>
          <div className="am-st-ct-copy"><b>설치했으면 켜기</b><p>이 브라우저가 PC의 연결 프로그램을 쓰게 해요. 브라우저가 ‘이 기기의 다른 앱 접근’을 물으면 허용해 주세요.</p></div>
          <div className="am-st-ct-act">{connectorSwitch}</div>
        </li>
        <li className="am-st-ct-step" data-state="todo">
          <span className="am-st-ct-num" aria-hidden="true">3</span>
          <div className="am-st-ct-copy"><b>프로그램에서 프린터 고르기</b><p>USB 프린터는 드라이버를 먼저 깔아요. 네트워크 프린터는 IP 주소만 넣으면 돼요. 그다음 위의 시험 인쇄로 확인해요.</p></div>
        </li>
      </ol>
      {!connector.enabled ? <p><button type="button" className="am-st-ct-link" onClick={() => choose(true)}>설치 없이 인쇄 창으로 쓸게요</button></p> : null}
    </section>;
  }
  return <section className="am-st-pm" aria-label="인쇄 방법">
    <div className="am-st-pm-head"><b>이 기기 · 인쇄 창</b><span className="am-st-ct-dot">인쇄할 때마다 창이 떠요</span></div>
    <p>이 기기는 인쇄 창으로만 인쇄할 수 있어요. 주문이 들어오자마자 창 없이 뽑으려면 윈도우 PC나 아티메뉴 앱(안드로이드)에서 이 화면을 열어 주세요.</p>
  </section>;
}

export default function ReceiptPrintSettings({ menuSiteName, kitchenPath }: { menuSiteName: string; kitchenPath?: string }) {
  const id = useId();
  const paper = useReceiptPaper();
  const autoPrint = useAutoPrintSince() !== null;
  const [testing, setTesting] = useState<ReceiptPrintEntry[]>([]);
  const [unsaved, setUnsaved] = useState(false);
  const native = useNativePrinter();
  const connector = useWindowsConnector();

  useReceiptPrint(testing, () => setTesting([]));

  return <div className="am-st-settings" data-solo="">
    <div className="am-st-settings-cards">
      <StCard title="영수증 · 주문표 인쇄" meta={<span className="am-st-muted am-st-nt-meta">이 브라우저에만 저장</span>}>
        <div className="am-st-nt-row" data-first="">
          <b id={`${id}-paper`}>용지 폭<small>영수증 프린터에 넣은 용지의 폭</small></b>
          <div className="am-st-chips" role="group" aria-labelledby={`${id}-paper`}>
            {RECEIPT_PAPERS.map(option => <button key={option.value} type="button" aria-pressed={paper === option.value}
              onClick={() => setUnsaved(!saveReceiptPaper(option.value))}>{option.label}</button>)}
          </div>
          <button type="button" className={amButtonClass({ variant: "outline", size: "sm" })} onClick={() => { const sample = sampleReceipt(menuSiteName); setTesting([{ ...sample, key: "receipt-test-kitchen", variant: "kitchen" }, sample]); }}>
            <PrinterFill aria-hidden="true" />시험 인쇄
          </button>
        </div>
        <PrintMethod native={native} connector={connector} connectorSwitch={<SwitchPrimitive.Root className="am-switch" aria-label="윈도우 연결 프로그램 사용" checked={connector.enabled}
          onCheckedChange={on => setUnsaved(!setWindowsConnectorEnabled(on))}>
          <SwitchPrimitive.Thumb className="am-switch-thumb" />
        </SwitchPrimitive.Root>} />
        <div className="am-st-nt-row">
          <b id={`${id}-auto`}>주문이 접수되면 자동 인쇄<small>매장 운영 화면이 켜져 있는 동안, 접수된 주문마다 가격 없는 주방 주문서를 한 장씩 뽑아요</small></b>
          <SwitchPrimitive.Root className="am-switch" aria-labelledby={`${id}-auto`} checked={autoPrint}
            onCheckedChange={on => setUnsaved(!saveAutoPrint(on))}>
            <SwitchPrimitive.Thumb className="am-switch-thumb" />
          </SwitchPrimitive.Root>
        </div>
        {unsaved ? <AmNotice tone="warning" role="status">이 브라우저가 저장을 막고 있어요. 새로고침하면 처음 설정으로 돌아가요.</AmNotice> : null}
        {native.printer ? <p className="am-st-nt-tip"><PrinterFill aria-hidden="true" /><span>{native.platform === "windows" ? "연결 프로그램에서" : "앱에서"} 고른 프린터로 인쇄 창 없이 바로 나와요. 시험 인쇄는 주방 주문서와 청구서를 한 장씩 뽑아요.</span></p>
        : <p className="am-st-nt-tip"><PrinterFill aria-hidden="true" /><span>인쇄 창에서 대상을 영수증 프린터로 고르고, 용지 크기가 프린터 용지와 같은지 확인해 주세요. 시험 인쇄는 주방 주문서와 청구서를 한 장씩 뽑아요. 두 장이 따로 잘리지 않으면 프린터 인쇄 기본 설정의 용지 절단에서 ‘페이지’를 부분 절단으로 바꿔 주세요.</span></p>}
        {kitchenPath && !native.inApp && connector.windows ? <details className="am-st-nt-fold">
          <summary>인쇄 창 없이 바로 인쇄 <span className="am-st-muted">(선택 · 윈도우)</span><ChevronDown aria-hidden="true" /></summary>
          <p className="am-st-nt-fold-lead">자동 인쇄 때마다 뜨는 인쇄 창을 없애고 싶을 때만 써요. 주방 PC에서 받아 두 번 누르면, 인쇄 창 없이 바로 나오는 주방 전용 창이 열려요.</p>
          <ol className="am-st-nt-steps">
            <li>아래 버튼으로 <code>{KITCHEN_SHORTCUT_FILE_NAME}</code>를 받아 바탕화면에 두고 두 번 눌러요. ‘위험할 수 있는 파일’ 안내가 나오면 ‘유지’ 또는 ‘실행’을 눌러요.</li>
            <li>열린 주방 창에서 처음 한 번만 로그인해요. 자동 인쇄와 용지 폭은 받은 그대로 켜져 있어요.</li>
            <li>윈도우 설정 › 프린터에서 영수증 프린터를 ‘기본값으로 설정’해요.</li>
            <li>주방 창은 다른 창 뒤에 있어도 인쇄돼요. 다만 작업 표시줄로 내리면(최소화) 멈추니 내리지 말아 주세요.</li>
            <li>컴퓨터를 켤 때마다 저절로 열리게 하려면, 윈도우 키 + R → <code>shell:startup</code> → 열린 폴더에 이 파일을 넣어요.</li>
          </ol>
          <button type="button" className={amButtonClass({ variant: "outline", size: "sm" })} onClick={() => downloadKitchenShortcut(kitchenPath, paper)}>
            주방용 바로가기 받기
          </button>
        </details> : null}
      </StCard>
    </div>
    <ReceiptPrintSheet receipts={testing} />
  </div>;
}
