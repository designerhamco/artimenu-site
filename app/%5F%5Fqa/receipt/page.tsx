import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import OrderReceipt, { type OrderReceiptData } from "@/components/mypage/OrderReceipt";
import "@/components/renewal/receipt.css";

export const metadata = { title: "Receipt fixture", robots: { index: false, follow: false } };

const ORDER: OrderReceiptData = {
  orderNumber: 1056, tableLabel: "테이블 2", createdAt: "2027-01-02T03:10:00Z", status: "served", paymentStatus: "unpaid", totalAmount: 11800, requestText: null,
  items: [
    { id: "a", name: "아메리카노", quantity: 2, lineTotal: 8000, options: [{ groupName: "추가", valueName: "샷 추가" }] },
    { id: "b", name: "버터 크루아상", quantity: 1, lineTotal: 3800, options: [] },
  ],
};
const box: CSSProperties = { border: "1px solid #d6d6d6", borderRadius: 4, padding: "12px 16px", fontSize: 20, background: "#fff" };

/** 로컬 예시 화면만: 이용가이드 인쇄 장면에 쓰는 실제 주문서 · 청구서 종이와, 어느 브라우저에서나 비슷한 인쇄 창 모양. ?view=dialog|kitchen|bill */
export default async function ReceiptFixture({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view = "bill" } = await searchParams;
  const paper = <OrderReceipt order={ORDER} menuSiteName="REAL MATCHA" variant={view === "bill" ? "bill" : "kitchen"} />;
  if (view === "dialog") return (
    <main style={{ display: "grid", placeItems: "center", height: "100vh", background: "#8a8a8a" }}>
      <section style={{ display: "grid", gridTemplateColumns: "460px 440px", width: 900, height: 600, overflow: "hidden", borderRadius: 12, background: "#fff", boxShadow: "0 24px 60px rgb(0 0 0 / 30%)" }}>
        <div style={{ display: "grid", placeItems: "center", background: "#ededed" }}><div style={{ width: 300, padding: "12px 0", background: "#fff", boxShadow: "0 2px 8px rgb(0 0 0 / 15%)" }}>{paper}</div></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20, padding: 32 }}>
          <b style={{ fontSize: 28 }}>인쇄</b>
          <label style={{ display: "grid", gap: 8, fontSize: 18, color: "#333" }}>대상<span data-printer style={{ ...box, border: "2px solid #000", fontWeight: 700, color: "#000" }}>영수증 프린터 ▾</span></label>
          <label style={{ display: "grid", gap: 8, fontSize: 18, color: "#333" }}>용지 크기<span style={{ ...box, color: "#000" }}>80mm ▾</span></label>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: "auto" }}><span style={box}>취소</span><span data-print style={{ ...box, borderColor: "#000", background: "#000", color: "#fff", fontWeight: 700 }}>인쇄</span></div>
        </div>
      </section>
    </main>
  );
  return (
    <main style={{ position: "relative", height: "100vh", overflow: "hidden", background: "#f3f1ed" }}>
      <div style={{ position: "absolute", top: 150, left: 540, width: 360, height: 640, zoom: 1 }}>
        <div style={{ position: "absolute", bottom: 150, left: 30, width: 300, padding: "20px 0 24px", background: "#fff", boxShadow: "0 8px 24px rgb(0 0 0 / 16%)" }}><div style={{ zoom: 1.1 }}>{paper}</div></div>
        <div style={{ position: "absolute", bottom: -30, left: -40, width: 440, height: 190, borderRadius: 24, background: "#26282d", boxShadow: "0 24px 50px rgb(0 0 0 / 25%)" }}>
          <div style={{ width: 340, height: 12, margin: "22px auto 0", borderRadius: 6, background: "#000" }} />
          <div style={{ width: 14, height: 14, margin: "96px 0 0 388px", borderRadius: "50%", background: "#3ddc84" }} />
        </div>
      </div>
    </main>
  );
}
