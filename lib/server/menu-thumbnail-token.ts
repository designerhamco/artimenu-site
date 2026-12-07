import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * 썸네일 촬영 전용 주소의 짧은 통행증 (2026-12-07). 서버만 아는 키로 서명하고 몇 분 뒤 끝난다.
 * 이 통행증이 있어야 /menu-capture/{id} 가 비공개 메뉴판도 그려 준다.
 */
const TOKEN_TTL_MS = 5 * 60 * 1000;

function key() {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("menu thumbnail token key is not configured");
  return createHash("sha256").update(`artimenu-menu-thumbnail:${secret}`).digest();
}

function sign(menuSiteId: string, expiresAt: number) {
  return createHmac("sha256", key()).update(`${menuSiteId}.${expiresAt}`).digest("base64url");
}

export function createMenuThumbnailToken(menuSiteId: string, now = Date.now()) {
  const expiresAt = now + TOKEN_TTL_MS;
  return `${expiresAt}.${sign(menuSiteId, expiresAt)}`;
}

export function verifyMenuThumbnailToken(menuSiteId: string, token: string | undefined, now = Date.now()) {
  if (!token) return false;
  const [expires, signature] = token.split(".");
  const expiresAt = Number(expires);
  if (!signature || !Number.isSafeInteger(expiresAt) || expiresAt < now || expiresAt > now + TOKEN_TTL_MS) return false;
  const expected = Buffer.from(sign(menuSiteId, expiresAt));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
