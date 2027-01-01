import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** 본인인증 번호를 만든 뒤 결과를 받아 주는 시간 */
export const IDENTITY_VERIFICATION_MINUTES = 30;

// KCP는 영문·숫자 40자까지만 받는다: 만든 시각 8자 + 무작위 8자 + 서명 24자
const ID_PATTERN = /^([0-9a-z]{8})([0-9a-f]{8})([0-9a-f]{24})$/;

export type IdentityVerificationScope = { userId: string; businessProfileId: string };

function sign(secret: string, scope: IdentityVerificationScope, head: string) {
  return createHmac("sha256", secret)
    .update(["artimenu-representative-phone-check", scope.userId, scope.businessProfileId, head].join("\n"))
    .digest("hex").slice(0, 24);
}

/** 계정과 사업자에 묶인 본인인증 번호. 다른 계정이 받은 번호는 쓸 수 없다. */
export function createIdentityVerificationId(secret: string, scope: IdentityVerificationScope, now = Date.now()) {
  const head = Math.floor(now / 1000).toString(36).padStart(8, "0") + randomBytes(4).toString("hex");
  return head + sign(secret, scope, head);
}

export function isIssuedIdentityVerificationId(secret: string, scope: IdentityVerificationScope, id: string, now = Date.now()) {
  const match = ID_PATTERN.exec(id);
  if (!match) return false;
  const age = now / 1000 - parseInt(match[1], 36);
  if (age < -60 || age > IDENTITY_VERIFICATION_MINUTES * 60) return false;
  return timingSafeEqual(Buffer.from(match[3]), Buffer.from(sign(secret, scope, match[1] + match[2])));
}

const normalizeName = (name: string) => name.normalize("NFC").replace(/\s+/g, "").toUpperCase();

export function isSamePersonName(left: string, right: string) {
  const name = normalizeName(left);
  return name.length > 0 && name === normalizeName(right);
}

/** 포트원에서 다시 읽은 본인인증 결과. 끝난 인증이고 우리 채널일 때만 이름을 돌려준다. */
export function readVerifiedName(payload: unknown, expected: { id: string; channelKey: string; allowTestChannel: boolean }) {
  const result = payload as {
    status?: unknown;
    id?: unknown;
    channel?: { type?: unknown; key?: unknown } | null;
    verifiedCustomer?: { name?: unknown } | null;
  } | null;
  if (!result || result.status !== "VERIFIED" || result.id !== expected.id) return null;
  if (result.channel?.key !== expected.channelKey) return null;
  if (result.channel.type !== "LIVE" && !(expected.allowTestChannel && result.channel.type === "TEST")) return null;
  const name = result.verifiedCustomer?.name;
  return typeof name === "string" && name.trim() ? name.trim() : null;
}
