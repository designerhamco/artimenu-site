import assert from "node:assert/strict";
import { test } from "node:test";
import { encodeEscPosRaster, layoutReceipt, receiptDotWidth, wrapReceiptText, type ReceiptMeasure } from "./receipt-raster";
import { connectorInfoJson } from "./windows-connector";

const measure: ReceiptMeasure = (text, font) => [...text].length * font.px * 0.5;

test("paper widths follow the Android app", () => {
  assert.equal(receiptDotWidth("80"), 576);
  assert.equal(receiptDotWidth("58"), 384);
});

test("wrap prefers spaces and breaks long words", () => {
  const font = { px: 20, bold: false };
  assert.deepEqual(wrapReceiptText("가나 다라 마바", font, 40, measure), ["가나", "다라", "마바"]);
  assert.deepEqual(wrapReceiptText("가나다라마", font, 40, measure), ["가나다라", "마"]);
  assert.deepEqual(wrapReceiptText("", font, 40, measure), [""]);
});

test("layout puts a pair's price on the right and centres titles", () => {
  const layout = layoutReceipt({ paper: "80", blocks: [
    { type: "text", text: "매장", align: "center", size: "l", bold: true },
    { type: "pair", left: "아메리카노 × 2", right: "9,000원" },
    { type: "rule" },
    { type: "box", text: "요청: 포크" },
  ] }, measure);
  assert.equal(layout.width, 576);
  const texts = layout.ops.filter(op => op.kind === "text");
  assert.equal(texts[0].kind === "text" && Math.round(texts[0].x), Math.round((576 - 2 * 36 * 0.5) / 2));
  const price = texts.find(op => op.kind === "text" && op.text === "9,000원");
  assert.ok(price && price.kind === "text" && Math.round(price.x + measure("9,000원", price.font)) === 576 - 16);
  assert.ok(layout.ops.some(op => op.kind === "fill"));
  assert.ok(layout.ops.some(op => op.kind === "stroke"));
  assert.ok(layout.height > 100);
});

test("raster bytes are GS v 0 bands, left dot in the high bit", () => {
  const bytes = encodeEscPosRaster(10, 2, (x, y) => x === 0 || (y === 1 && x === 9));
  assert.deepEqual([...bytes.slice(0, 8)], [0x1d, 0x76, 0x30, 0x00, 2, 0, 2, 0]);
  assert.deepEqual([...bytes.slice(8)], [0x80, 0x00, 0x80, 0x40]);
  const tall = encodeEscPosRaster(8, 241, () => false);
  assert.equal(tall.length, 8 + 240 + 8 + 1);
});

test("connector status turns into the app's info shape", () => {
  assert.equal(connectorInfoJson(undefined), "{\"configured\":false}");
  assert.equal(connectorInfoJson({ configured: false, name: "x" }), "{\"configured\":false}");
  assert.equal(JSON.parse(connectorInfoJson({ configured: true, name: "SRP", connection: "windows" })).name, "SRP");
});
