import assert from "node:assert/strict";
import test from "node:test";
import { cardApprovalDateForCancel, isValidCardInstallment, nativeCardCancelProblem, parseNativeCardTerminalInfo, parseNativePrinterInfo, readNativeCardAnswer, withRoParticle } from "@/lib/native-app";
import { buildReceiptDocument } from "@/lib/receipt-document";

test("parseNativePrinterInfo accepts only a configured printer with a known connection", () => {
  assert.deepEqual(parseNativePrinterInfo('{"configured":true,"name":"SRP-B300","connection":"usb"}'), { name: "SRP-B300", connection: "usb" });
  assert.equal(parseNativePrinterInfo('{"configured":false}'), null);
  assert.equal(parseNativePrinterInfo('{"configured":true,"name":"x","connection":"wifi"}'), null);
  assert.equal(parseNativePrinterInfo("not json"), null);
  assert.equal(parseNativePrinterInfo(undefined), null);
});

const order = {
  orderNumber: 7,
  tableLabel: "T1",
  createdAt: "2026-12-16T03:00:00.000Z",
  status: "accepted",
  paymentStatus: "unpaid",
  totalAmount: 9000,
  requestText: "덜 맵게",
  items: [{ id: "a", name: "아메리카노", quantity: 2, lineTotal: 9000, options: [{ groupName: "온도", valueName: "아이스" }] }],
};

test("kitchen document has no prices and lists quantity, options, request and count", () => {
  const doc = buildReceiptDocument(order, "가게", "kitchen", "58");
  assert.equal(doc.paper, "58");
  const text = JSON.stringify(doc.blocks);
  assert.ok(!text.includes("원"));
  assert.ok(text.includes("2 × 아메리카노"));
  assert.ok(text.includes("- 온도: 아이스"));
  assert.ok(text.includes("요청: 덜 맵게"));
  assert.ok(text.includes("메뉴 2개"));
});

test("bill document has the line price and the total", () => {
  const doc = buildReceiptDocument(order, "가게");
  assert.equal(doc.paper, "80");
  assert.ok(doc.blocks.some(block => block.type === "pair" && block.left === "합계" && block.right === "9,000원"));
});

test("card terminal info needs a provider and a name", () => {
  assert.deepEqual(parseNativeCardTerminalInfo('{"configured":true,"provider":"kis","name":"KIS 결제 앱","testMode":true}'), { provider: "kis", name: "KIS 결제 앱", testMode: true, canCancel: false, installment: false });
  assert.equal(parseNativeCardTerminalInfo('{"configured":true,"provider":"kis","name":"KIS","installment":true}')?.installment, true);
  assert.equal(parseNativeCardTerminalInfo('{"configured":false}'), null);
  assert.equal(parseNativeCardTerminalInfo("oops"), null);
});

test("a card answer counts only with ok, an approval number and the asked amount", () => {
  assert.deepEqual(readNativeCardAnswer({ ok: true, approvalNo: "12345678", amount: 15000, cardName: "시험카드" }, 15000),
    { approval: { approvalNo: "12345678", approvalDate: "", cardName: "시험카드", amount: 15000, installment: "" } });
  assert.deepEqual(readNativeCardAnswer({ ok: false, message: "한도 초과" }, 15000), { error: "한도 초과" });
  assert.ok("error" in readNativeCardAnswer({ ok: true, approvalNo: " " }, 15000));
  assert.ok("error" in readNativeCardAnswer({ ok: true, approvalNo: "1", amount: 9000 }, 15000));
});

test("card cancel takes the approval day as YYMMDD", () => {
  assert.equal(cardApprovalDateForCancel("20261217"), "261217");
  assert.equal(cardApprovalDateForCancel("2026-12-17"), "261217");
  assert.equal(cardApprovalDateForCancel("261217"), "261217");
  assert.equal(cardApprovalDateForCancel("1217"), null);
});

test("card cancel needs an amount, an approval number and a day", () => {
  assert.equal(nativeCardCancelProblem({ amount: 29700, approvalNo: "12345678", approvalDate: "2026-12-17" }), null);
  assert.match(nativeCardCancelProblem({ amount: 0, approvalNo: "12345678", approvalDate: "2026-12-17" }) ?? "", /금액/);
  assert.match(nativeCardCancelProblem({ amount: 29700, approvalNo: " ", approvalDate: "2026-12-17" }) ?? "", /승인번호/);
  assert.match(nativeCardCancelProblem({ amount: 29700, approvalNo: "12-34", approvalDate: "2026-12-17" }) ?? "", /승인번호/);
  assert.match(nativeCardCancelProblem({ amount: 29700, approvalNo: "12345678", approvalDate: "" }) ?? "", /승인일/);
});

test("할부 is 일시불, or 2–12 months from 50,000원", () => {
  assert.equal(isValidCardInstallment(0, 1000), true);
  assert.equal(isValidCardInstallment(3, 50000), true);
  assert.equal(isValidCardInstallment(3, 49999), false);
  assert.equal(isValidCardInstallment(1, 60000), false);
  assert.equal(isValidCardInstallment(13, 60000), false);
});

test("the particle after a terminal name follows its last syllable", () => {
  assert.equal(withRoParticle("시험용 가짜 단말기"), "시험용 가짜 단말기로");
  assert.equal(withRoParticle("KIS 결제 앱"), "KIS 결제 앱으로");
  assert.equal(withRoParticle("KIS정보통신"), "KIS정보통신으로");
  assert.equal(withRoParticle("카드 결제 앱 서울"), "카드 결제 앱 서울로");
  assert.equal(withRoParticle("KIS"), "KIS(으)로");
});
