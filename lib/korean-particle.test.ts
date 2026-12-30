import assert from "node:assert/strict";
import test from "node:test";
import { josa } from "./korean-particle";

test("particles follow the last sound of the word", () => {
  assert.equal(josa("카테고리", "을"), "카테고리를");
  assert.equal(josa("메뉴 그룹", "을"), "메뉴 그룹을");
  assert.equal(josa("코스", "은"), "코스는");
  assert.equal(josa("T1", "이"), "T1이");
  assert.equal(josa("T2", "을"), "T2를");
  assert.equal(josa("테이블 10", "을"), "테이블 10을");
});
