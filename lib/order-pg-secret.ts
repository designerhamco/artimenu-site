import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/*
 * 선결제 PG 비밀값 암호화 (2026-12-14, docs/prepay-pg-decision.md).
 * 사장님이 넣은 시크릿 키·웹훅 비밀을 AES-256-GCM으로 암호화한다. 마스터 키는 DB 밖 서버 환경변수에만 둔다.
 * 저장 형식: v1.<iv>.<tag>.<암호문> (base64url). 메뉴판 ID와 키 종류를 추가 인증 데이터로 묶어
 * 다른 메뉴판·다른 칸으로 옮긴 값은 풀리지 않는다.
 */

export type PgSecretKind = "secret" | "webhook";
export type PgSecretBinding = { menuSiteId: string; kind: PgSecretKind };

const VERSION = "v1";
const IV_BYTES = 12;
const TAG_BYTES = 16;
const MAX_SECRET_LENGTH = 500;

export class PgSecretError extends Error {
  constructor(readonly code: "KEK_INVALID" | "SECRET_INVALID" | "CIPHERTEXT_INVALID" | "DECRYPT_FAILED") {
    super(code);
  }
}

export function parsePgSecretKek(value: string | undefined | null): Buffer {
  const key = value ? Buffer.from(value.trim(), "base64") : Buffer.alloc(0);
  if (key.length !== 32) throw new PgSecretError("KEK_INVALID");
  return key;
}

function aad({ menuSiteId, kind }: PgSecretBinding) {
  return Buffer.from(`artimenu-order-pg:${VERSION}:${menuSiteId}:${kind}`, "utf8");
}

export function encryptPgSecret(plain: string, kek: Buffer, binding: PgSecretBinding): string {
  if (kek.length !== 32) throw new PgSecretError("KEK_INVALID");
  const value = plain.trim();
  if (!value || value.length > MAX_SECRET_LENGTH) throw new PgSecretError("SECRET_INVALID");
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", kek, iv, { authTagLength: TAG_BYTES });
  cipher.setAAD(aad(binding));
  const body = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString("base64url"), tag.toString("base64url"), body.toString("base64url")].join(".");
}

export function decryptPgSecret(token: string, kek: Buffer, binding: PgSecretBinding): string {
  if (kek.length !== 32) throw new PgSecretError("KEK_INVALID");
  const parts = token.split(".");
  if (parts.length !== 4 || parts[0] !== VERSION) throw new PgSecretError("CIPHERTEXT_INVALID");
  const [, ivText, tagText, bodyText] = parts;
  const iv = Buffer.from(ivText, "base64url");
  const tag = Buffer.from(tagText, "base64url");
  const body = Buffer.from(bodyText, "base64url");
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES || body.length === 0) throw new PgSecretError("CIPHERTEXT_INVALID");
  try {
    const decipher = createDecipheriv("aes-256-gcm", kek, iv, { authTagLength: TAG_BYTES });
    decipher.setAAD(aad(binding));
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
  } catch {
    throw new PgSecretError("DECRYPT_FAILED");
  }
}

/** 화면에 보여 줄 끝 4자리. 4자보다 짧은 값은 저장하지 않는다. */
export function pgSecretLast4(plain: string): string {
  const value = plain.trim();
  if (value.length < 8) throw new PgSecretError("SECRET_INVALID");
  return value.slice(-4);
}
