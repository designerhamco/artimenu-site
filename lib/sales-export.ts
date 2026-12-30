/**
 * 매출 엑셀 내려받기 (2026-12-30): the sheets of the workbook, built from the same `SalesReport` the screen draws, so
 * the file and the screen show the same period and the same numbers. Nothing new is counted here.
 */
import type { SalesPeriod } from "./sales-period";
import type { SalesReport, SalesReportStore } from "./sales-report";
import type { XlsxCell, XlsxSheet } from "./xlsx-lite";

export const SALES_METHOD_NAMES = { manual_card: "카드", manual_cash: "현금", pg: "온라인 결제", other: "기타" } as const;
export const SALES_MODE_NAMES = { table: "테이블", here: "매장 · 자리 미정", takeout: "포장" } as const;

/** The 결제 내역 sheet holds at most this many orders of one menu. */
export const SALES_EXPORT_MAX_ORDERS = 20_000;
/** One paid order of the period (no customer phone number or request). */
export type SalesExportOrder = {
  paidAt: string; createdAt: string; orderNumber: number | null; table: string; mode: string; method: string; amount: number;
  /** "말차 라떼 2, 크루아상 1" */
  items: string;
  /** 전체 메뉴판: the menu the order belongs to. */
  store?: string;
  /** 취소 · 미결제 sheet: what the order is, when it was cancelled and why. */
  state?: "paid" | "cancelled" | "refunded" | "unpaid";
  cancelledAt?: string;
  reason?: string;
};

export type SalesExportScope = { stores: SalesReportStore[]; skipped: Array<{ id: string; name: string; reason: string }> };

const pad = (value: number) => String(value).padStart(2, "0");
/** Korean time as 2026.12.30 14:20. */
export function salesExportStamp(now: Date) {
  const local = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return `${local.getUTCFullYear()}.${pad(local.getUTCMonth() + 1)}.${pad(local.getUTCDate())} ${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`;
}
/** An ISO time as Korean time: 2026.12.30 14:20. */
export const salesExportTime = (iso: string) => { const at = new Date(iso); return Number.isNaN(at.getTime()) ? "" : salesExportStamp(at); };
const dotted = (key: string) => key.replace(/-/g, ".");
/** The period as dates: 2026.12.01 – 2026.12.31 (one date for a single day). */
export const salesExportRange = (period: SalesPeriod) => period.from === period.to ? dotted(period.from) : `${dotted(period.from)} – ${dotted(period.to)}`;

/** 매출_{메뉴판 이름}_{20261201-20261231}.xlsx; characters a file name cannot hold are dropped. */
export function salesExportFileName(name: string, period: SalesPeriod) {
  const safe = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40) || "메뉴판";
  const compact = (key: string) => key.replace(/-/g, "");
  return `매출_${safe}_${period.from === period.to ? compact(period.from) : `${compact(period.from)}-${compact(period.to)}`}.xlsx`;
}

/** 결제 1건 평균, rounded to 100원 as on the screen. */
export const salesAveragePayment = (report: SalesReport) => report.totals.paidCount > 0 ? Math.round(report.totals.collected / report.totals.paidCount / 100) * 100 : 0;

const share = (part: number, total: number) => total > 0 ? Math.round(part / total * 100) : 0;
const bold = (value: string | number): XlsxCell => ({ value, bold: true });

export function buildSalesExportSheets({ report, period, name, now, scope, orders, others }: {
  report: SalesReport;
  period: SalesPeriod;
  /** The menu's name, or 전체 메뉴판. */
  name: string;
  now: Date;
  /** 전체 메뉴판 매출: one row per menu, and the menu of every item. */
  scope?: SalesExportScope;
  /** 결제 내역: the paid orders of the period, oldest first; left out when not read. `cut` = more orders than the sheet holds. */
  orders?: { rows: SalesExportOrder[]; cut: boolean };
  /** 취소 · 미결제: cancelled (refunds included) and unpaid orders of the period by order time; left out when not read. */
  others?: { rows: SalesExportOrder[]; cut: boolean };
}): XlsxSheet[] {
  const { totals } = report;
  const compare = period.compare.label;
  const methodTotal = report.methods.reduce((sum, row) => sum + row.collected, 0);
  const modeTotal = report.modes.reduce((sum, row) => sum + row.collected, 0);

  const summary: XlsxCell[][] = [
    [bold("매출 보고서"), name],
    ["기간", `${period.label} (${salesExportRange(period)})`],
    ["내려받은 때", `${salesExportStamp(now)} (한국 시간)`],
    ["기준", "결제 완료로 처리한 주문(취소 · 환불 · 미결제 제외)을 결제를 마친 때로 세요. 접수 주문은 주문이 들어온 때로 세요."],
    ...(scope ? [["메뉴판", `${scope.stores.length}곳 합계`] as XlsxCell[]] : []),
    [],
    [bold("항목"), bold("금액(원)"), bold("건수")],
    ["결제 완료", totals.collected, totals.paidCount],
    ["결제 1건 평균", totals.paidCount > 0 ? salesAveragePayment(report) : null],
    ["접수 주문 (취소 포함)", null, totals.orderCount],
    [`${compare} 결제 완료${period.current ? " (같은 때까지)" : ""}`, report.previousCollected],
    ["앞 기간 대비 (%)", report.change],
    ["취소 주문", totals.cancelledAmount, totals.cancelledCount],
    [period.current ? "아직 결제 안 됨" : "미결제로 남은 주문", totals.unpaidAmount, totals.unpaidCount],
    [],
    [bold("결제 수단"), bold("금액(원)"), bold("건수"), bold("비율(%)")],
    ...report.methods.map(row => [SALES_METHOD_NAMES[row.method], row.collected, row.paidCount, share(row.collected, methodTotal)] as XlsxCell[]),
    [],
    [bold("매장 · 포장"), bold("금액(원)"), bold("건수"), bold("비율(%)")],
    ...report.modes.map(row => [SALES_MODE_NAMES[row.mode], row.collected, row.paidCount, share(row.collected, modeTotal)] as XlsxCell[]),
  ];

  const passed = period.slots.map((slot, index) => ({ slot, bar: report.bars[index] })).filter(entry => entry.bar && !entry.slot.future);
  const hasBefore = passed.some(entry => entry.bar.previous !== null);
  const slotSheet: XlsxCell[][] = [
    [period.bucket === "month" ? "월" : "날짜", "결제 완료(원)", "결제 건수", "접수 주문", ...(hasBefore ? [`${compare}(원)`] : [])],
    ...passed.map(({ slot, bar }) => [period.bucket === "month" ? slot.name : `${dotted(slot.key)} (${slot.name.slice(-2, -1)})`, bar.collected, bar.paidCount, bar.orderCount, ...(hasBefore ? [bar.previous] : [])] as XlsxCell[]),
    [bold("합계"), bold(passed.reduce((sum, entry) => sum + entry.bar.collected, 0)), bold(passed.reduce((sum, entry) => sum + entry.bar.paidCount, 0)), bold(passed.reduce((sum, entry) => sum + entry.bar.orderCount, 0))],
  ];

  const hourBefore = report.hours.some(row => row.previous !== null);
  const hourSheet: XlsxCell[][] = [
    ["시간", "결제 완료(원)", "결제 건수", ...(hourBefore ? [`${compare}(원)`] : [])],
    ...report.hours.map(row => [`${row.hour}시`, row.collected, row.paidCount, ...(hourBefore ? [row.previous] : [])] as XlsxCell[]),
  ];

  const store = (item: { store?: { name: string } }) => scope ? [item.store?.name ?? ""] : [];
  const sold = report.items.filter(item => item.quantity >= 1);
  const itemSheet: XlsxCell[][] = [
    ["순위", ...(scope ? ["메뉴판"] : []), "메뉴", "수량", "금액(원)", "비고"],
    ...sold.map((item, index) => [index + 1, ...store(item), item.name, item.quantity, item.amount] as XlsxCell[]),
    ...(report.unsold ?? []).map(menu => [null, menu, 0, 0, "이 기간에 결제 없음 (지금 메뉴판에 보이는 메뉴)"] as XlsxCell[]),
  ];

  const cut = report.hourItems.some(group => group.itemCount > group.items.length);
  const hourItemSheet: XlsxCell[][] = [
    ["시간", ...(scope ? ["메뉴판"] : []), "메뉴", "수량", "금액(원)"],
    ...report.hourItems.flatMap(group => group.items.map(item => [`${group.hour}시`, ...store(item), item.name, item.quantity, item.amount] as XlsxCell[])),
    ...(cut ? [[], ["한 시간에 많이 팔린 50개까지 담았어요."]] as XlsxCell[][] : []),
  ];

  const sheets: XlsxSheet[] = [{ name: "요약", rows: summary, widths: [30, 18, 10, 10] }];
  if (scope) sheets.push({
    name: "매장별", headRows: 1, widths: [28, 16, 10, 10, 12, 30],
    rows: [
      ["메뉴판", "결제 완료(원)", "비율(%)", "결제 건수", "미결제 건수", "비고"],
      ...scope.stores.map(row => [row.name, row.collected, row.share, row.paidCount, row.unpaidCount] as XlsxCell[]),
      ...scope.skipped.map(row => [row.name, null, null, null, null, row.reason] as XlsxCell[]),
    ],
  });
  sheets.push(
    { name: period.bucket === "month" ? "월별" : "일별", rows: slotSheet, headRows: 1, widths: [18, 16, 10, 10, 16] },
    { name: "시간대별", rows: hourSheet, headRows: 1, widths: [10, 16, 10, 16] },
    { name: "메뉴별", rows: itemSheet, headRows: 1, widths: scope ? [8, 22, 30, 10, 14, 40] : [8, 30, 10, 14, 40] },
    { name: "시간대별 메뉴", rows: hourItemSheet, headRows: 1, widths: scope ? [8, 22, 30, 10, 14] : [8, 30, 10, 14] },
  );
  if (orders) {
    const methodName = (value: string) => SALES_METHOD_NAMES[value as keyof typeof SALES_METHOD_NAMES] ?? SALES_METHOD_NAMES.other;
    const modeName = (value: string) => SALES_MODE_NAMES[value as keyof typeof SALES_MODE_NAMES] ?? SALES_MODE_NAMES.table;
    const lead = scope ? [null] : [];
    sheets.push({
      name: "결제 내역", headRows: 1, widths: scope ? [22, 18, 18, 10, 14, 16, 12, 14, 60] : [18, 18, 10, 14, 16, 12, 14, 60],
      rows: [
        [...(scope ? ["메뉴판"] : []), "결제 시각", "주문 시각", "주문번호", "테이블", "매장 · 포장", "결제 수단", "금액(원)", "메뉴"],
        ...orders.rows.map(order => [...(scope ? [order.store ?? ""] : []), salesExportTime(order.paidAt), salesExportTime(order.createdAt), order.orderNumber, order.table, modeName(order.mode), methodName(order.method), order.amount, order.items] as XlsxCell[]),
        [...lead, bold("합계"), null, bold(`${orders.rows.length.toLocaleString("ko-KR")}건`), null, null, null, bold(orders.rows.reduce((sum, order) => sum + order.amount, 0))],
        ...(orders.cut ? [[], [`주문이 많아 ${scope ? "메뉴판마다 " : ""}먼저 결제한 ${SALES_EXPORT_MAX_ORDERS.toLocaleString("ko-KR")}건까지만 담았어요. 기간을 나눠 받으면 모두 볼 수 있어요.`]] as XlsxCell[][] : []),
        [],
        ["결제 완료로 처리한 주문만 담아요(취소 · 환불 · 미결제 제외). 시각은 한국 시간이에요."],
      ],
    });
  }
  if (others) {
    const modeName = (value: string) => SALES_MODE_NAMES[value as keyof typeof SALES_MODE_NAMES] ?? SALES_MODE_NAMES.table;
    const STATES = { cancelled: "취소", refunded: "환불 후 취소", unpaid: period.current ? "아직 결제 안 됨" : "미결제", paid: "" } as const;
    const lead = scope ? [null] : [];
    const cancelled = others.rows.filter(order => order.state === "cancelled" || order.state === "refunded");
    const refunded = cancelled.filter(order => order.state === "refunded");
    const unpaid = others.rows.filter(order => order.state === "unpaid");
    const total = (label: string, rows: SalesExportOrder[]): XlsxCell[] => [...lead, bold(label), null, null, bold(`${rows.length.toLocaleString("ko-KR")}건`), null, null, bold(rows.reduce((sum, order) => sum + order.amount, 0))];
    sheets.push({
      name: "취소 · 미결제", headRows: 1, widths: scope ? [22, 16, 18, 18, 10, 14, 16, 14, 30, 60] : [16, 18, 18, 10, 14, 16, 14, 30, 60],
      rows: [
        [...(scope ? ["메뉴판"] : []), "구분", "주문 시각", "취소 시각", "주문번호", "테이블", "매장 · 포장", "금액(원)", "취소 사유", "메뉴"],
        ...others.rows.map(order => [...(scope ? [order.store ?? ""] : []), STATES[order.state ?? "paid"], salesExportTime(order.createdAt), order.cancelledAt ? salesExportTime(order.cancelledAt) : null,
          order.orderNumber, order.table, modeName(order.mode), order.amount, order.reason || null, order.items] as XlsxCell[]),
        [],
        total("취소 주문 (환불 포함)", cancelled),
        total("그중 환불 후 취소", refunded),
        total(period.current ? "아직 결제 안 됨" : "미결제로 남은 주문", unpaid),
        ...(others.cut ? [[], [`주문이 많아 ${scope ? "메뉴판마다 " : ""}먼저 들어온 ${SALES_EXPORT_MAX_ORDERS.toLocaleString("ko-KR")}건까지만 담았어요. 기간을 나눠 받으면 모두 볼 수 있어요.`]] as XlsxCell[][] : []),
        [],
        ["이 기간에 들어온 주문 가운데 취소한 주문(환불 후 취소 포함)과 아직 결제하지 않은 주문이에요. 매출에는 들어가지 않아요. 시각은 한국 시간이에요."],
      ],
    });
  }
  return sheets;
}
