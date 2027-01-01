import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { build } from "esbuild";

import { BUSINESS_STOP_MESSAGES, getBusinessStopReason } from "./business-operating-status";

async function loadVerification() {
  const result = await build({
    entryPoints: ["lib/business-verification.ts"],
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    plugins: [{
      name: "server-only-stub",
      setup(b) {
        b.onResolve({ filter: /^server-only$/ }, a => ({ path: a.path, namespace: "stub" }));
        b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export {};" }));
      },
    }],
  });
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`) as Promise<typeof import("./business-verification")>;
}

const reply = (valid: string, status?: Record<string, string>) => ({ status_code: "OK", data: [{ valid, valid_msg: valid === "01" ? "" : "확인할 수 없습니다.", status }] });

test("휴업·폐업은 코드나 이름 어느 쪽으로도 알아본다", () => {
  assert.equal(getBusinessStopReason("폐업자"), "closed");
  assert.equal(getBusinessStopReason("휴업자"), "suspended");
  assert.equal(getBusinessStopReason(null, "03"), "closed");
  assert.equal(getBusinessStopReason("", "02"), "suspended");
  assert.equal(getBusinessStopReason("계속사업자", "01"), null);
  assert.equal(getBusinessStopReason(null), null);
});

test("정보가 맞아도 휴업·폐업이면 인증하지 않는다", async () => {
  const { normalizeNtsBusinessVerificationResponse: normalize } = await loadVerification();

  const active = normalize(reply("01", { b_stt: "계속사업자", b_stt_cd: "01", tax_type: "부가가치세 일반과세자" }));
  assert.equal(active.verified, true);
  assert.equal(active.stopReason, null);

  const closed = normalize(reply("01", { b_stt: "폐업자", b_stt_cd: "03" }));
  assert.equal(closed.verified, false);
  assert.equal(closed.stopReason, "closed");
  assert.equal(closed.message, BUSINESS_STOP_MESSAGES.closed);

  const suspended = normalize(reply("01", { b_stt: "휴업자", b_stt_cd: "02" }));
  assert.equal(suspended.verified, false);
  assert.equal(suspended.message, BUSINESS_STOP_MESSAGES.suspended);

  // 정보가 다르면 사업자 상태를 알려 주지 않는다.
  const mismatch = normalize(reply("02", { b_stt: "폐업자", b_stt_cd: "03" }));
  assert.equal(mismatch.verified, false);
  assert.equal(mismatch.stopReason, null);
  assert.equal(mismatch.message, "확인할 수 없습니다.");
});

test("구매와 복구 결제도 저장된 사업자 상태를 결제 전에 확인한다", () => {
  for (const [path, charge] of [
    ["app/api/business-subscriptions/start/route.ts", "await getCompletedBusinessProvisioning({"],
    ["app/api/business-subscriptions/restore/start/route.ts", "await payWithBillingKey({"],
  ]) {
    const source = readFileSync(path, "utf8");
    const check = source.indexOf("getBusinessStopReason(");
    assert.ok(check > 0 && source.includes("business_status, verification_status"), path);
    assert.ok(check < source.lastIndexOf(charge), path);
  }
});
