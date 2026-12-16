import "server-only";

import { createHash, randomInt } from "node:crypto";

import {
  STEP_UP_CODE_TTL_MS,
  stepUpWindowMs,
  type StepUpScope,
  nextSendAllowedAt,
  parseVerifyOutcome,
  type StepUpStatus,
  type StepUpVerifyOutcome,
} from "@/lib/account-step-up";
import { isEmailProviderConfigured, sendNotificationEmail } from "@/lib/email-notifications";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/*
 * 보안 3단계 (2026-12-10): 중요한 작업 전 본인 확인. 확인 기록은 로그인 세션(JWT session_id)에 묶여서
 * 다른 기기의 세션은 이 확인을 쓸 수 없다. 테이블은 service role만 읽고 쓴다.
 */

const TABLE = "account_step_up_challenges";

type Session = { userId: string; sessionId: string; email: string | null; loginAt: number | null };

// 로그인할 때 직접 넣은 것(비밀번호·메일 코드·인증 앱)만 본인 확인으로 친다. 카카오 같은 외부 로그인과 토큰 갱신은 제외.
const FRESH_LOGIN_METHODS = new Set(["password", "otp", "totp", "mfa/totp"]);

function readLoginAt(amr: unknown): number | null {
  if (!Array.isArray(amr)) return null;
  let latest: number | null = null;
  for (const entry of amr) {
    const method = (entry as { method?: unknown })?.method;
    const timestamp = (entry as { timestamp?: unknown })?.timestamp;
    if (typeof method !== "string" || !FRESH_LOGIN_METHODS.has(method) || typeof timestamp !== "number") continue;
    const at = timestamp * 1000;
    if (latest === null || at > latest) latest = at;
  }
  return latest;
}

export class StepUpError extends Error {
  constructor(message: string, readonly status = 400, readonly retryAt?: number) { super(message); }
}

type ServerClient = Awaited<ReturnType<typeof createClient>>;

async function readSession(supabase?: ServerClient): Promise<Session | null> {
  const db = supabase ?? await createClient();
  const { data, error } = await db.auth.getClaims();
  const claims = data?.claims as Record<string, unknown> | undefined;
  if (error || !claims) return null;
  const userId = typeof claims.sub === "string" ? claims.sub : null;
  const sessionId = typeof claims.session_id === "string" ? claims.session_id : null;
  if (!userId || !sessionId) return null;
  return { userId, sessionId, email: typeof claims.email === "string" ? claims.email : null, loginAt: readLoginAt(claims.amr) };
}

function hashCode(session: Session, code: string) {
  return createHash("sha256").update(`${session.userId}:${session.sessionId}:${code}`).digest("hex");
}

function admin() {
  // Table and RPC are not in the generated types yet.
  return createAdminClient() as unknown as {
    from: (table: string) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
    rpc: (name: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
  };
}

async function hasTotp(supabase: ServerClient) {
  const { data } = await supabase.auth.mfa.listFactors();
  return Boolean(data?.totp?.some(factor => factor.status === "verified"));
}

/**
 * 지금 로그인 세션이 정해진 시간(기본 10분, 직원 관리 1시간) 안에 본인 확인을 마쳤는지.
 * 기록을 읽지 못하면 false(막는다).
 */
export async function hasRecentStepUp(supabase?: ServerClient, scope: StepUpScope = "default"): Promise<boolean> {
  const session = await readSession(supabase);
  if (!session) return false;
  const windowStart = Date.now() - stepUpWindowMs(scope);
  // 방금 비밀번호(또는 메일 코드·인증 앱)로 로그인한 세션은 그 로그인이 곧 본인 확인이다 (2026-12-16, user: "다시 안묻는다면서 왜이렇게 물어대는거야").
  if (session.loginAt !== null && session.loginAt >= windowStart && session.loginAt <= Date.now() + 60_000) return true;
  const since = new Date(windowStart).toISOString();
  const { data, error } = await admin().from(TABLE)
    .select("id")
    .eq("user_id", session.userId)
    .eq("session_id", session.sessionId)
    .gte("verified_at", since)
    .limit(1);
  if (error) {
    console.error("[account-step-up] read failed", { message: error.message });
    return false;
  }
  return Array.isArray(data) && data.length > 0;
}

export async function getStepUpStatus(scope: StepUpScope = "default"): Promise<StepUpStatus | null> {
  const supabase = await createClient();
  const session = await readSession(supabase);
  if (!session) return null;
  const [verified, totpEnabled] = await Promise.all([hasRecentStepUp(supabase, scope), hasTotp(supabase)]);
  return { verified, email: session.email, totpEnabled };
}

function buildCodeEmail(code: string, purpose: string) {
  const subject = `[아티메뉴] 본인 확인 코드 ${code}`;
  const text = [
    `${purpose} 전에 본인 확인을 위해 아래 코드를 넣어 주세요.`,
    "",
    `본인 확인 코드: ${code}`,
    "",
    "코드는 10분 동안 쓸 수 있어요.",
    "직접 요청하지 않았다면 이 메일은 지우고, 비밀번호를 바꿔 주세요.",
  ].join("\n");
  const html = `<!doctype html><html lang="ko"><body style="margin:0;padding:32px 16px;background:#f6f6f6;font-family:Pretendard,'Apple SD Gothic Neo',sans-serif;color:#000">
<div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid #e2e2e2;padding:32px 28px">
<p style="margin:0 0 8px;font-size:13px;letter-spacing:.12em;color:#777">ARTIMENU</p>
<h1 style="margin:0 0 12px;font-size:20px;font-weight:700">본인 확인 코드</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#333">${escapeHtml(purpose)} 전에 본인 확인을 위해 아래 코드를 넣어 주세요.</p>
<p style="margin:0 0 20px;padding:16px 0;background:#f6f6f6;text-align:center;font-size:32px;font-weight:700;letter-spacing:.3em">${code}</p>
<p style="margin:0;font-size:13px;line-height:1.6;color:#777">코드는 10분 동안 쓸 수 있어요. 직접 요청하지 않았다면 이 메일은 지우고, 비밀번호를 바꿔 주세요.</p>
</div></body></html>`;
  return { subject, text, html };
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}

const PURPOSE_MAX = 30;

export async function sendStepUpEmailCode(purposeInput: unknown): Promise<{ expiresAt: number; resendAt: number }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const session = await readSession(supabase);
  if (!user || !session || session.userId !== user.id) throw new StepUpError("로그인이 필요해요.", 401);
  if (!user.email || !user.email_confirmed_at) throw new StepUpError("확인된 이메일이 없어 코드를 보낼 수 없어요. 1:1 문의로 알려 주세요.");

  const db = admin();
  const now = Date.now();
  const { data: recent, error: recentError } = await db.from(TABLE)
    .select("created_at, session_id, expires_at, verified_at")
    .eq("user_id", session.userId)
    .eq("method", "email")
    .gte("created_at", new Date(now - 30 * 60 * 1000).toISOString())
    .order("created_at", { ascending: false })
    .limit(10);
  if (recentError) throw new StepUpError("코드를 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.", 500);
  const rows = recent as { created_at: string; session_id: string; expires_at: string; verified_at: string | null }[];
  const retryAt = nextSendAllowedAt(rows.map(row => Date.parse(row.created_at)), now);
  // 1분 안에 같은 세션으로 보낸 코드가 아직 쓸 수 있으면 오류 대신 그 코드를 그대로 쓰게 한다 (창을 다시 연 경우).
  const latest = rows[0];
  if (retryAt && latest && latest.session_id === session.sessionId && !latest.verified_at
    && Date.parse(latest.expires_at) > now && now - Date.parse(latest.created_at) < 60 * 1000) {
    return { expiresAt: Date.parse(latest.expires_at), resendAt: retryAt };
  }
  if (retryAt) throw new StepUpError("코드를 너무 자주 받았어요. 잠시 뒤 다시 받아 주세요.", 429, retryAt);

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const expiresAt = now + STEP_UP_CODE_TTL_MS;
  const { error: insertError } = await db.from(TABLE).insert({
    user_id: session.userId,
    session_id: session.sessionId,
    method: "email",
    code_hash: hashCode(session, code),
    expires_at: new Date(expiresAt).toISOString(),
  });
  if (insertError) throw new StepUpError("코드를 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.", 500);

  // Old rows are useless after a day; clean them up opportunistically.
  void db.from(TABLE).delete().lt("created_at", new Date(now - 24 * 60 * 60 * 1000).toISOString()).then(() => undefined, () => undefined);

  const purpose = typeof purposeInput === "string" && purposeInput.trim() ? purposeInput.trim().slice(0, PURPOSE_MAX) : "중요한 작업";
  if (!isEmailProviderConfigured() && process.env.NODE_ENV !== "production") {
    console.info(`[account-step-up] 개발용 본인 확인 코드 (${user.email}): ${code}`);
  } else {
    const mail = buildCodeEmail(code, purpose);
    const sent = await sendNotificationEmail({ to: user.email, ...mail });
    if (!sent.ok) {
      console.error("[account-step-up] email failed", { provider: sent.provider });
      throw new StepUpError("메일을 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.", 502);
    }
  }
  return { expiresAt, resendAt: now + 60 * 1000 };
}

async function recordVerified(session: Session, method: "email" | "totp") {
  const nowIso = new Date().toISOString();
  const { error } = await admin().from(TABLE).insert({
    user_id: session.userId,
    session_id: session.sessionId,
    method,
    expires_at: nowIso,
    verified_at: nowIso,
  });
  if (error) throw new StepUpError("본인 확인을 저장하지 못했어요. 다시 시도해 주세요.", 500);
}

export async function verifyStepUpEmailCode(code: string): Promise<StepUpVerifyOutcome> {
  const session = await readSession();
  if (!session) throw new StepUpError("로그인이 필요해요.", 401);
  const { data, error } = await admin().rpc("verify_account_step_up", {
    p_user_id: session.userId,
    p_session_id: session.sessionId,
    p_code_hash: hashCode(session, code),
  });
  if (error) throw new StepUpError("코드를 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요.", 500);
  return parseVerifyOutcome(data);
}

/** 인증 앱 코드로 확인. 성공하면 세션이 aal2가 되고 같은 세션에 확인 기록을 남긴다. */
export async function verifyStepUpTotp(code: string, factorIdInput?: string): Promise<boolean> {
  const supabase = await createClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp?.find(item => item.status === "verified" && (!factorIdInput || item.id === factorIdInput));
  if (!factor) throw new StepUpError("켜진 인증 앱이 없어요.");
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (error) return false;
  const session = await readSession(supabase);
  if (!session) throw new StepUpError("로그인이 필요해요.", 401);
  await recordVerified(session, "totp");
  return true;
}

/** 2단계 인증을 처음 켤 때: 등록한 인증 앱 코드를 확인하면 그 자체로 본인 확인을 마친 것으로 본다. */
export async function recordTotpStepUp() {
  const session = await readSession();
  if (session) await recordVerified(session, "totp");
}
