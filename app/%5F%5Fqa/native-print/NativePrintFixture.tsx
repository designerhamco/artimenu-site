"use client";

import { useState } from "react";
import ReceiptPrintSheet, { type ReceiptPrintEntry } from "@/components/mypage/ReceiptPrintSheet";
import { useNativePrinter, useReceiptPrint } from "@/components/mypage/useReceiptPrint";
import { openNativePrinterSettings } from "@/lib/native-app";
import WindowsConnectorBridge from "@/components/mypage/WindowsConnectorBridge";

const order: ReceiptPrintEntry["order"] = {
  orderNumber: 1024,
  tableLabel: "창가 3번",
  createdAt: "2026-12-16T03:00:00.000Z",
  status: "accepted",
  paymentStatus: "unpaid",
  totalAmount: 23500,
  requestText: "포크 2개 주세요",
  items: [
    { id: "a", name: "아메리카노", quantity: 2, lineTotal: 9000, options: [{ groupName: "온도", valueName: "아이스" }] },
    { id: "b", name: "바닐라빈 크림 라떼 (오틀리 변경 가능)", quantity: 1, lineTotal: 6500, options: [{ groupName: "우유", valueName: "오트" }] },
    { id: "c", name: "레몬 파운드케이크", quantity: 1, lineTotal: 8000, options: [] },
  ],
};

export default function NativePrintFixture() {
  const [entries, setEntries] = useState<ReceiptPrintEntry[]>([]);
  const native = useNativePrinter();
  useReceiptPrint(entries, () => setEntries([]));
  return <main style={{ padding: 24, display: "grid", gap: 12, maxWidth: 480 }}>
    <WindowsConnectorBridge />
    <h1>앱 인쇄 시험</h1>
    <p data-native-state>{native.inApp ? `앱 안 · 프린터: ${native.printer ? `${native.printer.name} (${native.printer.connection})` : "없음"}` : "앱 밖 (브라우저)"}</p>
    <button type="button" data-print-kitchen onClick={() => setEntries([{ key: "k", order, menuSiteName: "시험 가게", variant: "kitchen" }])}>주방 주문서 인쇄</button>
    <button type="button" data-print-both onClick={() => setEntries([{ key: "k", order, menuSiteName: "시험 가게", variant: "kitchen" }, { key: "b", order, menuSiteName: "시험 가게" }])}>주방 주문서 + 청구서</button>
    {native.inApp ? <button type="button" onClick={openNativePrinterSettings}>프린터 설정 열기</button> : null}
    <ReceiptPrintSheet receipts={entries} />
  </main>;
}
