import "server-only";

import type { User } from "@supabase/supabase-js";

import {
  CONSENT_POLICY_VERSION,
  hasCurrentConsent,
  signUpAgreedToCurrentVersion,
  type ConsentRecordContext,
  type ConsentRecordType,
} from "@/lib/consent-records";
import { createAdminClient } from "@/lib/supabase/admin";

/*
 * 6단계 (2026-12-10): 동의 기록 저장. 기록은 account_consent_records(service role만 쓰기)에 남기고,
 * 현재 버전에 동의했다는 표시는 app_metadata.consents에 둔다. app_metadata는 세션 토큰에 실려
 * 프록시가 네트워크 없이 동의 여부를 읽는다. 표시를 바꾼 뒤에는 호출한 쪽이 세션을 새로 고친다.
 */

const TABLE = "account_consent_records";

type ConsentEntry = { type: ConsentRecordType; agreed: boolean };

function db() {
  // The table is not in the generated types yet.
  return createAdminClient() as unknown as {
    from: (table: string) => { insert: (rows: unknown[]) => PromiseLike<{ error: { message: string } | null }> };
    auth: ReturnType<typeof createAdminClient>["auth"];
  };
}

function versionOf(type: ConsentRecordType) {
  // 광고 수신 동의는 처리방침 버전에 기대어 기록한다.
  return type === "terms" ? CONSENT_POLICY_VERSION.terms : CONSENT_POLICY_VERSION.privacy;
}

export async function recordConsents(userId: string, entries: ConsentEntry[], context: ConsentRecordContext, agreedAt?: string) {
  if (entries.length === 0) return;
  const at = agreedAt && !Number.isNaN(Date.parse(agreedAt)) ? new Date(agreedAt).toISOString() : new Date().toISOString();
  const { error } = await db().from(TABLE).insert(entries.map(entry => ({
    user_id: userId,
    consent_type: entry.type,
    version: versionOf(entry.type),
    agreed: entry.agreed,
    context,
    agreed_at: at,
  })));
  if (error) throw new Error(`consent record insert failed: ${error.message}`);
}

/** 현재 버전에 동의했다는 표시를 계정에 남긴다. app_metadata는 키 단위로 합쳐진다. */
export async function markCurrentConsent(userId: string) {
  const { error } = await db().auth.admin.updateUserById(userId, {
    app_metadata: { consents: { ...CONSENT_POLICY_VERSION } },
  });
  if (error) throw new Error(`consent mark failed: ${error.message}`);
}

/**
 * 이메일 가입자가 인증 메일을 눌러 처음 로그인할 때, 가입 화면에서 현재 버전에 동의한 기록을 옮긴다.
 * 옮겼으면 true (세션을 새로 고쳐야 한다). 이미 표시가 있거나 가입 때 동의 정보가 없으면 false.
 */
export async function carrySignUpConsent(user: Pick<User, "id" | "app_metadata" | "user_metadata">) {
  if (hasCurrentConsent(user.app_metadata) || !signUpAgreedToCurrentVersion(user.user_metadata)) return false;
  const meta = user.user_metadata as Record<string, unknown>;
  const agreedAt = typeof meta.consent_agreed_at === "string" ? meta.consent_agreed_at : undefined;
  await recordConsents(user.id, [
    { type: "terms", agreed: true },
    { type: "privacy", agreed: true },
    { type: "marketing", agreed: meta.marketing_accepted === true },
  ], "sign_up", agreedAt);
  await markCurrentConsent(user.id);
  return true;
}
