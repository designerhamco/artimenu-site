import assert from "node:assert/strict";
import test from "node:test";
import { randomBytes } from "node:crypto";
import { decryptPgSecret, encryptPgSecret, parsePgSecretKek, pgSecretLast4 } from "./order-pg-secret";

const kek = randomBytes(32);
const binding = { menuSiteId: "33333333-3333-4333-8333-333333333333", kind: "secret" as const };
const secret = "test_sk_zXLkKEypNArWmo50nX3lmeaxYG5R";

test("암호화한 시크릿 키는 같은 메뉴판·칸에서만 풀린다", () => {
  const token = encryptPgSecret(secret, kek, binding);
  assert.match(token, /^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  assert.ok(!token.includes(secret));
  assert.equal(decryptPgSecret(token, kek, binding), secret);
  assert.throws(() => decryptPgSecret(token, kek, { ...binding, kind: "webhook" }), /DECRYPT_FAILED/);
  assert.throws(() => decryptPgSecret(token, kek, { ...binding, menuSiteId: "44444444-4444-4444-8444-444444444444" }), /DECRYPT_FAILED/);
  assert.throws(() => decryptPgSecret(token, randomBytes(32), binding), /DECRYPT_FAILED/);
});

test("같은 값도 매번 다른 암호문이 된다", () => {
  assert.notEqual(encryptPgSecret(secret, kek, binding), encryptPgSecret(secret, kek, binding));
});

test("고친 암호문과 다른 형식은 거절한다", () => {
  const [v, iv, tag, body] = encryptPgSecret(secret, kek, binding).split(".");
  const flipped = Buffer.from(body, "base64url");
  flipped[0] ^= 1;
  assert.throws(() => decryptPgSecret([v, iv, tag, flipped.toString("base64url")].join("."), kek, binding), /DECRYPT_FAILED/);
  assert.throws(() => decryptPgSecret(`v2.${iv}.${tag}.${body}`, kek, binding), /CIPHERTEXT_INVALID/);
  assert.throws(() => decryptPgSecret("v1.abc", kek, binding), /CIPHERTEXT_INVALID/);
});

test("마스터 키는 32바이트 base64만 받는다", () => {
  assert.equal(parsePgSecretKek(kek.toString("base64")).length, 32);
  assert.throws(() => parsePgSecretKek(undefined), /KEK_INVALID/);
  assert.throws(() => parsePgSecretKek(randomBytes(16).toString("base64")), /KEK_INVALID/);
  assert.throws(() => encryptPgSecret(secret, randomBytes(16), binding), /KEK_INVALID/);
});

test("빈 값·너무 긴 값은 저장하지 않고 끝 4자리만 보여 준다", () => {
  assert.throws(() => encryptPgSecret("   ", kek, binding), /SECRET_INVALID/);
  assert.throws(() => encryptPgSecret("x".repeat(501), kek, binding), /SECRET_INVALID/);
  assert.equal(pgSecretLast4(secret), "YG5R");
  assert.throws(() => pgSecretLast4("short"), /SECRET_INVALID/);
});
