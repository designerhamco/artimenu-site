import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_RECEIPT_PAPER, AUTO_PRINT_SINCE_KEY, RECEIPT_PAPER_KEY, parseReceiptPaper, readAutoPrintSince, readReceiptPaper, saveAutoPrint, saveReceiptPaper } from "./receipt-paper";

test("영수증 용지 폭은 58mm만 따로 인식하고 나머지는 80mm로 읽는다", () => {
  assert.equal(DEFAULT_RECEIPT_PAPER, "80");
  assert.equal(parseReceiptPaper("58"), "58");
  assert.equal(parseReceiptPaper("80"), "80");
  for (const value of [null, undefined, "", "57", 58, "a4"]) assert.equal(parseReceiptPaper(value), "80");
});

test("용지 폭은 이 브라우저에 저장되고, 저장을 막은 브라우저에서도 바뀐 값을 알린다", () => {
  const original = globalThis.window;
  const storage = new Map<string, string>();
  const events: string[] = [];
  const fakeWindow = {
    localStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => { storage.set(key, value); } },
    dispatchEvent: (event: Event) => { events.push(event.type); return true; },
  };
  Object.defineProperty(globalThis, "window", { value: fakeWindow, configurable: true, writable: true });
  try {
    assert.equal(readReceiptPaper(), "80");
    assert.equal(saveReceiptPaper("58"), true);
    assert.equal(storage.get(RECEIPT_PAPER_KEY), "58");
    assert.equal(readReceiptPaper(), "58");
    fakeWindow.localStorage.setItem = () => { throw new Error("blocked"); };
    assert.equal(saveReceiptPaper("80"), false);
    assert.equal(events.length, 2);
  } finally {
    Object.defineProperty(globalThis, "window", { value: original, configurable: true, writable: true });
  }
});

test("자동 인쇄는 꺼진 채 시작하고, 켠 순간부터의 주문만 뽑도록 켠 시각을 남긴다", () => {
  const original = globalThis.window;
  const storage = new Map<string, string>();
  const fakeWindow = {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => { storage.set(key, value); },
      removeItem: (key: string) => { storage.delete(key); },
    },
    dispatchEvent: () => true,
  };
  Object.defineProperty(globalThis, "window", { value: fakeWindow, configurable: true, writable: true });
  try {
    assert.equal(readAutoPrintSince(), null);
    assert.equal(saveAutoPrint(true, 1_765_000_000_000), true);
    assert.equal(storage.get(AUTO_PRINT_SINCE_KEY), "1765000000000");
    assert.equal(readAutoPrintSince(), 1_765_000_000_000);
    storage.set(AUTO_PRINT_SINCE_KEY, "abc");
    assert.equal(readAutoPrintSince(), null);
    assert.equal(saveAutoPrint(false), true);
    assert.equal(storage.has(AUTO_PRINT_SINCE_KEY), false);
  } finally {
    Object.defineProperty(globalThis, "window", { value: original, configurable: true, writable: true });
  }
});
