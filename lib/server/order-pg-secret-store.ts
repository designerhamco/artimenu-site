import "server-only";

import { createHmac } from "node:crypto";

import {
  decryptPgSecret,
  encryptPgSecret,
  parsePgSecretKek,
  type PgSecretBinding,
} from "@/lib/order-pg-secret";

/*
 * 서버 전용: 마스터 키(ORDER_PG_SECRET_KEK, 32바이트 base64)는 여기서만 읽는다.
 * 복호화한 값은 PG 호출 직전에만 쓰고, 응답·로그·오류 메시지에 넣지 않는다.
 */
function kek() {
  return parsePgSecretKek(process.env.ORDER_PG_SECRET_KEK);
}

export function sealOrderPgSecret(plain: string, binding: PgSecretBinding) {
  return encryptPgSecret(plain, kek(), binding);
}

export function openOrderPgSecret(token: string, binding: PgSecretBinding) {
  return decryptPgSecret(token, kek(), binding);
}

/** 테스트 결제 표(쿠키) 서명 키: 마스터 키에서 따로 뽑아 쓴다. */
export function orderPgTicketKey() {
  return createHmac("sha256", kek()).update("artimenu-order-pg-test-ticket:v1").digest();
}
