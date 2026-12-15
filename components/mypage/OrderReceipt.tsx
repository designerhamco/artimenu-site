import { CUSTOMER_ORDER_STATUS_LABELS } from "@/lib/customer-order-history";
import { formatKoreanDateTime } from "@/lib/korean-date-time";
import type { ReceiptPaper } from "@/lib/receipt-paper";
import type { OrderDashboardItem, OrderDashboardOrder } from "@/lib/server/order-management-service";

export const STATUS_LABELS: Record<string, string> = { ...CUSTOMER_ORDER_STATUS_LABELS, ready: "조리완료", served: "픽업·서빙 완료" };
export const PAYMENT_LABELS: Record<string, string> = {
  unpaid: "미결제",
  manual_paid: "외부 결제 완료",
  paid: "결제 완료 · 온라인",
  cancelled: "결제 취소",
  refunded: "환불 완료",
};
export const formatAmount = (value: number) => `${value.toLocaleString("ko-KR")}원`;

export type OrderReceiptData = Pick<OrderDashboardOrder, "orderNumber" | "tableLabel" | "createdAt" | "status" | "paymentStatus" | "totalAmount" | "requestText"> & {
  items: (Pick<OrderDashboardItem, "id" | "name" | "quantity" | "lineTotal"> & {
    options: Pick<OrderDashboardItem["options"][number], "groupName" | "valueName">[];
  })[];
};

/**
 * One printed receipt / kitchen ticket. Sized for the chosen roll (`paper`: 80mm prints 72mm wide, 58mm prints
 * 48mm) in print units, so the thermal printer gets the same layout whatever the screen was. Styles live in
 * components/renewal/receipt.css (`.am-receipt`), loaded by ReceiptPrintSheet.
 */
export default function OrderReceipt({
  order,
  menuSiteName,
  paper = "80",
  variant = "bill",
}: {
  order: OrderReceiptData;
  menuSiteName: string;
  paper?: ReceiptPaper;
  /** bill = 청구서 · 영수증 with prices; kitchen = 주방 주문서 (no prices: number, table, quantity × menu, options, request). */
  variant?: "bill" | "kitchen";
}) {
  if (variant === "kitchen") return (
    <section data-order-receipt data-receipt-paper={paper} data-receipt-kind="kitchen" className="am-receipt">
      <p className="am-receipt-kind">주방 주문서 · {menuSiteName}</p>
      <p className="am-receipt-number">#{order.orderNumber}</p>
      <p className="am-receipt-table">{order.tableLabel}</p>
      <p className="am-receipt-time">{formatKoreanDateTime(order.createdAt)}</p>
      <hr className="am-receipt-rule" />
      {order.items.map((item) => (
        <div key={item.id} className="am-receipt-item">
          <p className="am-receipt-kline"><span className="am-receipt-qty">{item.quantity}</span><span className="am-receipt-kname">{item.name}</span></p>
          {item.options.map((option) => (
            <p key={`${item.id}-${option.groupName}-${option.valueName}`} className="am-receipt-option">
              - {option.groupName}: {option.valueName}
            </p>
          ))}
        </div>
      ))}
      {order.requestText ? <p className="am-receipt-request">요청: {order.requestText}</p> : null}
      <hr className="am-receipt-rule" />
      <p className="am-receipt-state">메뉴 {order.items.reduce((sum, item) => sum + item.quantity, 0)}개</p>
    </section>
  );
  return (
    <section data-order-receipt data-receipt-paper={paper} className="am-receipt">
      <h2 className="am-receipt-store">{menuSiteName}</h2>
      <p className="am-receipt-head">
        #{order.orderNumber} · {order.tableLabel}
      </p>
      <p className="am-receipt-time">{formatKoreanDateTime(order.createdAt)}</p>
      <hr className="am-receipt-rule" />
      {order.items.map((item) => (
        <div key={item.id} className="am-receipt-item">
          <p className="am-receipt-line">
            <span className="am-receipt-name">{item.name} × {item.quantity}</span>
            <span className="am-receipt-price">{formatAmount(item.lineTotal)}</span>
          </p>
          {item.options.map((option) => (
            <p key={`${item.id}-${option.groupName}-${option.valueName}`} className="am-receipt-option">
              + {option.groupName}: {option.valueName}
            </p>
          ))}
        </div>
      ))}
      {order.requestText ? <p className="am-receipt-request">요청: {order.requestText}</p> : null}
      <hr className="am-receipt-rule" />
      <p className="am-receipt-line am-receipt-total">
        <span>합계</span>
        <span className="am-receipt-price">{formatAmount(order.totalAmount)}</span>
      </p>
      <p className="am-receipt-state">
        주문: {STATUS_LABELS[order.status] ?? order.status} / 결제: {PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus}
      </p>
    </section>
  );
}
