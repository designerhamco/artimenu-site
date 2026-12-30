import assert from "node:assert/strict";
import { inflateRawSync } from "node:zlib";
import test from "node:test";

import { buildSalesExportSheets, salesExportFileName, salesExportRange, salesExportStamp } from "./sales-export";
import { resolveSalesPeriod } from "./sales-period";
import { buildSalesReport, combineSalesReports, type SalesReportRows } from "./sales-report";
import { createXlsx, xlsxColumn, xlsxSheetNames, type XlsxCell } from "./xlsx-lite";

const NOW = new Date("2026-12-30T05:20:00.000Z");
const rows = (): SalesReportRows => ({
  totals: { orderCount: 12, paidCount: 9, collected: 310_000, cancelledCount: 1, cancelledAmount: 12_000, unpaidCount: 2, unpaidAmount: 30_000 },
  series: [{ bucket: "2026-12-29", orderCount: 5, paidCount: 4, collected: 110_000 }, { bucket: "2026-12-30", orderCount: 7, paidCount: 5, collected: 200_000 }],
  hours: [{ hour: 12, paidCount: 6, collected: 220_000 }, { hour: 13, paidCount: 3, collected: 90_000 }],
  methods: [{ method: "manual_card", paidCount: 7, collected: 250_000 }, { method: "manual_cash", paidCount: 2, collected: 60_000 }],
  modes: [{ mode: "table", paidCount: 8, collected: 280_000 }, { mode: "takeout", paidCount: 1, collected: 30_000 }],
  items: [{ name: "말차 <라떼> & 크림", quantity: 20, amount: 130_000 }, { name: "아메리카노", quantity: 40, amount: 180_000 }],
  hourItems: [{ hour: 12, name: "아메리카노", quantity: 30, amount: 135_000, itemCount: 2 }, { hour: 12, name: "말차 <라떼> & 크림", quantity: 12, amount: 78_000, itemCount: 2 }],
});
const period = resolveSalesPeriod({ period: "month", date: "2026-12" }, NOW);
const report = buildSalesReport({ period, current: rows(), previous: null, previousPartial: null, menuNames: ["아메리카노", "유자차"], now: NOW });
const plain = (cell: XlsxCell) => cell !== null && typeof cell === "object" ? cell.value : cell;
const find = (sheet: { rows: XlsxCell[][] }, label: string) => sheet.rows.find(row => plain(row[0] ?? null) === label)?.map(plain);

test("the workbook holds the same numbers as the report", () => {
  const sheets = buildSalesExportSheets({ report, period, name: "말차 카페", now: NOW });
  assert.deepEqual(sheets.map(sheet => sheet.name), ["요약", "일별", "시간대별", "메뉴별", "시간대별 메뉴"]);
  const [summary, days, hours, items, hourItems] = sheets;
  assert.deepEqual(find(summary, "결제 완료"), ["결제 완료", 310_000, 9]);
  assert.deepEqual(find(summary, "취소 주문"), ["취소 주문", 12_000, 1]);
  assert.deepEqual(find(summary, "아직 결제 안 됨"), ["아직 결제 안 됨", 30_000, 2]);
  assert.deepEqual(find(summary, "카드"), ["카드", 250_000, 7, 81]);
  assert.deepEqual(find(summary, "포장"), ["포장", 30_000, 1, 10]);
  // Days up to today only, and their sum equals the total.
  assert.equal(days.rows.length, 1 + 30 + 1);
  assert.deepEqual(find(days, "2026.12.30 (수)"), ["2026.12.30 (수)", 200_000, 5, 7]);
  assert.deepEqual(find(days, "합계"), ["합계", 310_000, 9, 12]);
  assert.deepEqual(find(hours, "12시"), ["12시", 220_000, 6]);
  // Most sold first, then the menus never sold.
  assert.deepEqual(items.rows.slice(1).map(row => row.map(plain)), [
    [1, "아메리카노", 40, 180_000], [2, "말차 <라떼> & 크림", 20, 130_000], [null, "유자차", 0, 0, "이 기간에 결제 없음 (지금 메뉴판에 보이는 메뉴)"],
  ]);
  assert.deepEqual(hourItems.rows[1].map(plain), ["12시", "아메리카노", 30, 135_000]);
});

test("전체 메뉴판 adds 매장별 and the menu of every item", () => {
  const combined = combineSalesReports([{ site: { id: "a", name: "본점" }, report }, { site: { id: "b", name: "2호점" }, report }]);
  assert.ok(combined);
  const sheets = buildSalesExportSheets({ report: combined.report, period, name: "전체 메뉴판", now: NOW, scope: { stores: combined.stores, skipped: [{ id: "c", name: "3호점", reason: "매출을 볼 권한이 없어요" }] } });
  assert.deepEqual(sheets.map(sheet => sheet.name), ["요약", "매장별", "일별", "시간대별", "메뉴별", "시간대별 메뉴"]);
  assert.deepEqual(find(sheets[0], "결제 완료"), ["결제 완료", 620_000, 18]);
  assert.deepEqual(find(sheets[1], "본점"), ["본점", 310_000, 50, 9, 2]);
  assert.deepEqual(find(sheets[1], "3호점"), ["3호점", null, null, null, null, "매출을 볼 권한이 없어요"]);
  assert.deepEqual(sheets[4].rows[0], ["순위", "메뉴판", "메뉴", "수량", "금액(원)", "비고"]);
});

test("file name, range and time stamp", () => {
  assert.equal(salesExportFileName("말차/카페: 본점", period), "매출_말차 카페 본점_20261201-20261231.xlsx");
  assert.equal(salesExportFileName("", resolveSalesPeriod({ period: "day", date: "2026-12-30" }, NOW)), "매출_메뉴판_20261230.xlsx");
  assert.equal(salesExportRange(period), "2026.12.01 – 2026.12.31");
  assert.equal(salesExportStamp(NOW), "2026.12.30 14:20");
});

/** Reads a stored ZIP back into path → text. */
function unzip(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const files = new Map<string, string>();
  let offset = 0;
  while (view.getUint32(offset, true) === 0x04034b50) {
    const method = view.getUint16(offset + 8, true), size = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true), extra = view.getUint16(offset + 28, true);
    const start = offset + 30 + nameLength + extra;
    const data = bytes.subarray(start, start + size);
    files.set(new TextDecoder().decode(bytes.subarray(offset + 30, offset + 30 + nameLength)), new TextDecoder().decode(method === 8 ? inflateRawSync(data) : data));
    offset = start + size;
  }
  return files;
}

test("createXlsx writes a workbook Excel can open", () => {
  const bytes = createXlsx(buildSalesExportSheets({ report, period, name: "말차 카페", now: NOW }), NOW);
  const files = unzip(bytes);
  assert.deepEqual([...files.keys()].slice(0, 5), ["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml", "xl/_rels/workbook.xml.rels", "xl/styles.xml"]);
  assert.equal([...files.keys()].filter(path => path.startsWith("xl/worksheets/")).length, 5);
  assert.match(files.get("xl/workbook.xml") ?? "", /<sheet name="요약" sheetId="1" r:id="rId1"\/>/);
  const items = files.get("xl/worksheets/sheet4.xml") ?? "";
  // Text is escaped, numbers are number cells.
  assert.match(items, /말차 &lt;라떼&gt; &amp; 크림/);
  assert.match(items, /<c r="D2" s="2"><v>180000<\/v><\/c>/);
  assert.match(items, /<c r="A1" t="inlineStr" s="1">/);
  for (const [path, text] of files) assert.ok(text.startsWith("<?xml"), path);
});

test("sheet names and columns", () => {
  assert.equal(xlsxColumn(0), "A");
  assert.equal(xlsxColumn(25), "Z");
  assert.equal(xlsxColumn(26), "AA");
  assert.deepEqual(xlsxSheetNames(["요약", "요약", "a/b:c", ""]), ["요약", "요약 (2)", "a b c", "Sheet4"]);
});

test("결제 내역 lists the paid orders and adds them up", () => {
  const orders = { cut: false, rows: [
    { paidAt: "2026-12-29T03:05:00.000Z", createdAt: "2026-12-29T02:40:00.000Z", orderNumber: 1061, table: "T3", mode: "table", method: "manual_card", amount: 110_000, items: "아메리카노 2, 크루아상 1" },
    { paidAt: "2026-12-30T04:10:00.000Z", createdAt: "2026-12-30T03:55:00.000Z", orderNumber: 1062, table: "", mode: "takeout", method: "pg", amount: 200_000, items: "말차 라떼 1" },
  ] };
  const sheet = buildSalesExportSheets({ report, period, name: "말차 카페", now: NOW, orders }).at(-1);
  assert.equal(sheet?.name, "결제 내역");
  assert.deepEqual(sheet?.rows[1], ["2026.12.29 12:05", "2026.12.29 11:40", 1061, "T3", "테이블", "카드", 110_000, "아메리카노 2, 크루아상 1"]);
  assert.deepEqual(sheet?.rows[2], ["2026.12.30 13:10", "2026.12.30 12:55", 1062, "", "포장", "온라인 결제", 200_000, "말차 라떼 1"]);
  // The sum of the rows is the period's 결제 완료.
  assert.deepEqual(sheet?.rows[3].map(plain), ["합계", null, "2건", null, null, null, 310_000]);
  const all = buildSalesExportSheets({ report, period, name: "전체 메뉴판", now: NOW, scope: { stores: [], skipped: [] }, orders: { cut: true, rows: orders.rows.map(order => ({ ...order, store: "본점" })) } }).at(-1);
  assert.deepEqual(all?.rows[0].slice(0, 2), ["메뉴판", "결제 시각"]);
  assert.equal(all?.rows[1][0], "본점");
  assert.deepEqual(all?.rows[3].map(plain), [null, "합계", null, "2건", null, null, null, 310_000]);
  assert.match(String(all?.rows[5][0]), /20,000건까지만/);
});

test("취소 · 미결제 lists cancelled, refunded and unpaid orders with their sums", () => {
  const order = (state: "cancelled" | "refunded" | "unpaid", orderNumber: number, amount: number, extra = {}) => ({
    paidAt: "", createdAt: "2026-12-29T02:40:00.000Z", orderNumber, table: "T1", mode: "table", method: "other", amount, items: "아메리카노 1", state, ...extra,
  });
  const others = { cut: false, rows: [
    order("cancelled", 1070, 5_000, { cancelledAt: "2026-12-29T02:45:00.000Z", reason: "재료가 떨어졌어요" }),
    order("refunded", 1071, 7_000, { cancelledAt: "2026-12-29T03:00:00.000Z", reason: "손님 요청" }),
    order("unpaid", 1072, 15_000), order("unpaid", 1073, 15_000),
  ] };
  const sheet = buildSalesExportSheets({ report, period, name: "말차 카페", now: NOW, orders: { rows: [], cut: false }, others }).at(-1);
  assert.equal(sheet?.name, "취소 · 미결제");
  assert.deepEqual(sheet?.rows[1], ["취소", "2026.12.29 11:40", "2026.12.29 11:45", 1070, "T1", "테이블", 5_000, "재료가 떨어졌어요", "아메리카노 1"]);
  assert.deepEqual(sheet?.rows[2].slice(0, 3), ["환불 후 취소", "2026.12.29 11:40", "2026.12.29 12:00"]);
  assert.deepEqual(sheet?.rows[3].slice(0, 3), ["아직 결제 안 됨", "2026.12.29 11:40", null]);
  assert.deepEqual(sheet?.rows[6].map(plain), ["취소 주문 (환불 포함)", null, null, "2건", null, null, 12_000]);
  assert.deepEqual(sheet?.rows[7].map(plain), ["그중 환불 후 취소", null, null, "1건", null, null, 7_000]);
  // Same as the summary's 미결제 (2건 · 30,000원).
  assert.deepEqual(sheet?.rows[8].map(plain), ["아직 결제 안 됨", null, null, "2건", null, null, 30_000]);
});
