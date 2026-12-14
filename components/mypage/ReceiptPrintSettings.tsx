"use client";

import { useEffect, useId, useState } from "react";
import { PrinterFill } from "@/app/components/ui/site-icon";
import { amButtonClass, AmNotice } from "@/components/renewal";
import { AmOpsCard } from "@/components/renewal/AmOps";
import ReceiptPrintSheet, { useReceiptPaper, type ReceiptPrintEntry } from "@/components/mypage/ReceiptPrintSheet";
import { RECEIPT_PAPERS, saveReceiptPaper } from "@/lib/receipt-paper";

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
export default function ReceiptPrintSettings({ menuSiteName }: { menuSiteName: string }) {
  const id = useId();
  const paper = useReceiptPaper();
  const [testing, setTesting] = useState<ReceiptPrintEntry[]>([]);
  const [unsaved, setUnsaved] = useState(false);

  useEffect(() => {
    if (!testing.length) return;
    const clear = () => setTesting([]);
    window.addEventListener("afterprint", clear, { once: true });
    const timer = window.setTimeout(() => window.print(), 0);
    return () => {
      window.removeEventListener("afterprint", clear);
      window.clearTimeout(timer);
    };
  }, [testing]);

  return <div className="am-ops-settings">
    <div className="am-ops-settings-cards">
      <AmOpsCard title="영수증 · 주문표 인쇄" meta={<span className="am-ops-muted am-ops-nt-meta">이 브라우저에만 저장</span>}>
        <div className="am-ops-nt-row" data-first="">
          <b id={`${id}-paper`}>용지 폭<small>영수증 프린터에 넣은 용지의 폭</small></b>
          <div className="am-ops-chips" role="group" aria-labelledby={`${id}-paper`}>
            {RECEIPT_PAPERS.map(option => <button key={option.value} type="button" aria-pressed={paper === option.value}
              onClick={() => setUnsaved(!saveReceiptPaper(option.value))}>{option.label}</button>)}
          </div>
          <button type="button" className={amButtonClass({ variant: "outline", size: "sm" })} onClick={() => setTesting([sampleReceipt(menuSiteName)])}>
            <PrinterFill aria-hidden="true" />시험 인쇄
          </button>
        </div>
        {unsaved ? <AmNotice tone="warning" role="status">이 브라우저가 저장을 막고 있어요. 새로고침하면 80mm로 돌아가요.</AmNotice> : null}
        <p className="am-ops-nt-tip"><PrinterFill aria-hidden="true" /><span>인쇄 창에서 대상을 영수증 프린터로 고르고, 용지 크기가 프린터 용지와 같은지 확인해 주세요. 청구서 · 영수증 · 주방 주문표가 모두 이 폭으로 나와요.</span></p>
      </AmOpsCard>
    </div>
    <ReceiptPrintSheet receipts={testing} />
  </div>;
}
