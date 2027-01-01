import "server-only";

import type { User } from "@supabase/supabase-js";

import { BUSINESS_STOP_MESSAGES, getBusinessStopReason } from "@/lib/business-operating-status";
import { formatKoreanDate } from "@/lib/notification-email-templates";
import { sendNotificationEmail } from "@/lib/email-notifications";
import { getConfiguredPublicMenuOrigin } from "@/lib/menu-url";
import {
  APPLICATION_KEEP_DAYS,
  APPLICATION_REJECT_REASON_MAX,
  APPLICATION_REMINDER_DAYS,
  BUSINESS_DOCUMENT_BUCKET,
  BUSINESS_DOCUMENT_DAILY_LIMIT,
  BUSINESS_DOCUMENT_LABELS,
  BUSINESS_DOCUMENT_SIGNED_URL_SECONDS,
  OPEN_APPLICATION_STATUSES,
  createBusinessDocumentPath,
  detectBusinessDocumentType,
  isApplicantRelation,
  isOwnBusinessDocumentPath,
  isValidBirthDate,
  mergeBusinessDocuments,
  parseBusinessDocuments,
  validateBusinessDocumentFile,
  type BusinessDocument,
  type PurchaseApplicationStatus,
} from "@/lib/purchase-application";
import {
  buildApplicationApprovedEmail,
  buildApplicationReceivedEmail,
  buildApplicationRejectedEmail,
  buildApplicationReminderEmail,
  type ApplicationEmail,
} from "@/lib/purchase-application-emails";
import { createInAppNotificationOnce } from "@/lib/server/in-app-notification-service";
import { checkPurchaseOrder } from "@/lib/server/purchase-order-check";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Database, Json } from "@/lib/supabase/types";

export type PurchaseApplicationRow = Database["public"]["Tables"]["business_purchase_applications"]["Row"];

const TABLE = "business_purchase_applications";
const DAY_MS = 24 * 60 * 60 * 1000;

export class PurchaseApplicationError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

/** 본인인증이 준비될 때까지 꺼 둔다. 꺼져 있으면 지금의 구매 방식 그대로다. */
export function isRepresentativeCheckEnabled() {
  return process.env.REPRESENTATIVE_CHECK_ENABLED?.trim().toLowerCase() === "true";
}

const storage = () => createAdminClient().storage.from(BUSINESS_DOCUMENT_BUCKET);
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString();
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export async function getOpenPurchaseApplication(userId: string) {
  const { data, error } = await createAdminClient().from(TABLE).select("*")
    .eq("user_id", userId).in("status", [...OPEN_APPLICATION_STATUSES]).maybeSingle();
  if (error) throw new PurchaseApplicationError("신청 상태를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  return data;
}

/** 다른 사람의 진행 중인 신청이 맡아 둔 주소인지 */
export async function isSlugHeldByApplication(slug: string, exceptUserId?: string) {
  let query = createAdminClient().from(TABLE).select("id").eq("slug", slug).in("status", [...OPEN_APPLICATION_STATUSES]);
  if (exceptUserId) query = query.neq("user_id", exceptUserId);
  const { data, error } = await query.limit(1);
  if (error) throw new PurchaseApplicationError("메뉴판 주소를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  return data.length > 0;
}

/** 파일은 브라우저가 일회용 주소로 저장소에 바로 올린다 (서버 요청 크기 한도를 피하기 위해서). */
export async function createBusinessDocumentUpload(userId: string, file: { type: string; size: number }) {
  const problem = validateBusinessDocumentFile(file);
  if (problem) throw new PurchaseApplicationError(problem);
  const { data: files, error: listError } = await storage().list(userId, { limit: 100, sortBy: { column: "created_at", order: "desc" } });
  if (listError) throw new PurchaseApplicationError("서류를 올리지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  const since = Date.now() - DAY_MS;
  if (files.filter(item => item.created_at && new Date(item.created_at).getTime() > since).length >= BUSINESS_DOCUMENT_DAILY_LIMIT) {
    throw new PurchaseApplicationError("오늘은 서류를 더 올릴 수 없어요. 내일 다시 시도해 주세요.", 429);
  }
  const path = createBusinessDocumentPath(userId, file.type);
  const { data, error } = await storage().createSignedUploadUrl(path);
  if (error || !data) throw new PurchaseApplicationError("서류를 올리지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  return { path, token: data.token };
}

/** 이 사람이 실제로 올린 파일인지, 형식과 크기가 맞는지 파일을 열어 확인한다. */
async function verifyUploadedDocuments(userId: string, documents: BusinessDocument[]) {
  return Promise.all(documents.map(async document => {
    const label = BUSINESS_DOCUMENT_LABELS[document.kind];
    if (!isOwnBusinessDocumentPath(userId, document.path)) throw new PurchaseApplicationError(`${label}을 다시 올려 주세요.`);
    const { data, error } = await storage().download(document.path);
    if (error || !data) throw new PurchaseApplicationError(`${label}을 다시 올려 주세요.`);
    const type = detectBusinessDocumentType(new Uint8Array(await data.slice(0, 16).arrayBuffer()));
    const problem = validateBusinessDocumentFile({ type: type ?? "", size: data.size });
    if (problem || !type) throw new PurchaseApplicationError(`${label}: ${problem}`);
    return { ...document, size: data.size, type };
  }));
}

async function removeDocumentFiles(paths: string[]) {
  if (paths.length === 0) return true;
  const { error } = await storage().remove(paths);
  if (error) console.warn("[purchase-application] document cleanup pending", { count: paths.length });
  return !error;
}

/** 파일을 지운 뒤에만 기록을 비운다. 지우지 못하면 기록이 남아 매일 도는 정리가 다시 시도한다. */
async function clearDocuments(application: Pick<PurchaseApplicationRow, "id" | "documents">) {
  const removed = await removeDocumentFiles(parseBusinessDocuments(application.documents).map(document => document.path));
  if (!removed) return false;
  const { error } = await createAdminClient().from(TABLE).update({ documents: [] }).eq("id", application.id);
  return !error;
}

async function sendEmail(to: string | null | undefined, email: ApplicationEmail) {
  if (!to) return false;
  try {
    const result = await sendNotificationEmail({ to, ...email });
    if (!result.ok) console.error("[purchase-application] email failed", result.provider);
    return result.ok;
  } catch {
    console.error("[purchase-application] email failed");
    return false;
  }
}

async function getAccountEmail(userId: string) {
  const { data } = await createAdminClient().auth.admin.getUserById(userId);
  return data.user?.email ?? null;
}

function getOrigin() {
  return getConfiguredPublicMenuOrigin() ?? "https://artimenu-site.vercel.app";
}

function getMenuName(application: Pick<PurchaseApplicationRow, "order_payload" | "slug">) {
  const payload = application.order_payload;
  const name = payload && typeof payload === "object" && !Array.isArray(payload) ? text(payload.menuName) : "";
  return name || application.slug;
}

async function notifyAdmins(applicationId: string) {
  const { data } = await createAdminClient().from("admin_users").select("user_id");
  const email = buildApplicationReceivedEmail(getOrigin(), applicationId);
  await Promise.all((data ?? []).map(async admin => sendEmail(await getAccountEmail(admin.user_id), email)));
}

/**
 * 신청을 새로 만들거나, 진행 중인 신청의 템플릿·주소를 바꾸거나, 반려된 서류를 다시 보낸다.
 * 서류를 이미 받은 신청에서 템플릿만 바꿀 때는 서류를 다시 받지 않는다.
 */
export async function savePurchaseApplication(user: User, input: Record<string, unknown>) {
  if (!isRepresentativeCheckEnabled()) throw new PurchaseApplicationError("아직 준비 중인 기능이에요.", 503);
  const db = createAdminClient();
  const open = await getOpenPurchaseApplication(user.id);
  const nextDocuments = parseBusinessDocuments(input.documents);

  let orderFields: Pick<PurchaseApplicationRow, "slug" | "order_payload" | "consent_snapshot" | "business_profile_id" | "business_registration_number" | "representative_name"> | null = null;
  if (input.order && typeof input.order === "object" && !Array.isArray(input.order)) {
    const order = input.order as Record<string, unknown>;
    const checked = checkPurchaseOrder(order);
    if (!checked.ok) throw new PurchaseApplicationError(checked.message, checked.status);
    const { data: profile, error } = await db.from("business_profiles")
      .select("id, business_registration_number, representative_name, business_status, verification_status, representative_checked_at")
      .eq("id", text(order.businessProfileId)).eq("user_id", user.id).maybeSingle();
    if (error) throw new PurchaseApplicationError("사업자 정보를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
    if (!profile || profile.verification_status !== "verified") throw new PurchaseApplicationError("사업자 인증을 먼저 마쳐 주세요.", 403);
    const stopReason = getBusinessStopReason(profile.business_status);
    if (stopReason) throw new PurchaseApplicationError(BUSINESS_STOP_MESSAGES[stopReason], 403);
    if (profile.representative_checked_at && !open) throw new PurchaseApplicationError("대표자 확인을 이미 마쳤어요. 바로 결제할 수 있어요.", 409);
    if (open && open.business_registration_number !== profile.business_registration_number) {
      throw new PurchaseApplicationError("다른 사업자로 신청하려면 진행 중인 신청을 먼저 취소해 주세요.", 409);
    }
    const [site, held] = await Promise.all([
      db.from("menu_sites").select("id").eq("slug", checked.desiredSlug).maybeSingle(),
      isSlugHeldByApplication(checked.desiredSlug, user.id),
    ]);
    if (site.error) throw new PurchaseApplicationError("메뉴판 주소를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
    if (site.data || held) throw new PurchaseApplicationError("이미 사용 중인 주소예요. 다른 주소를 입력해 주세요.", 409);
    orderFields = {
      slug: checked.desiredSlug,
      order_payload: { ...order, desiredSlug: checked.desiredSlug } as Json,
      consent_snapshot: (input.consentSnapshot && typeof input.consentSnapshot === "object" ? input.consentSnapshot : null) as Json | null,
      business_profile_id: profile.id,
      business_registration_number: profile.business_registration_number,
      representative_name: profile.representative_name,
    };
  }
  if (!open && !orderFields) throw new PurchaseApplicationError("신청 내용을 다시 확인해 주세요.");

  const now = new Date().toISOString();
  const sendsDocuments = !open || open.status === "rejected";
  if (!sendsDocuments) {
    if (nextDocuments.length > 0) throw new PurchaseApplicationError("서류는 이미 받았어요. 확인이 끝날 때까지 기다려 주세요.", 409);
    if (!orderFields) throw new PurchaseApplicationError("신청 내용을 다시 확인해 주세요.");
  }

  // 반려된 신청에서 서류 없이 온 요청은 템플릿만 바꾸는 것이다. 서류는 반려 상태로 남는다.
  if (open && orderFields && nextDocuments.length === 0) {
    const { data, error } = await db.from(TABLE).update({ ...orderFields, updated_at: now })
      .eq("id", open.id).eq("status", open.status).select("*").maybeSingle();
    if (error?.code === "23505") throw new PurchaseApplicationError("이미 사용 중인 주소예요. 다른 주소를 입력해 주세요.", 409);
    if (error) throw new PurchaseApplicationError("신청을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
    if (!data) throw new PurchaseApplicationError("신청 상태가 바뀌었어요. 새로고침해 주세요.", 409);
    return data;
  }

  const relation = input.applicantRelation ?? open?.applicant_relation;
  if (!isApplicantRelation(relation)) throw new PurchaseApplicationError("대표자와의 관계를 골라 주세요.");
  const applicantName = text(input.applicantName) || open?.applicant_name || "";
  const applicantBirthDate = text(input.applicantBirthDate) || open?.applicant_birth_date || "";
  if (relation !== "self") {
    if (!applicantName || applicantName.length > 30) throw new PurchaseApplicationError("신청하는 분의 이름을 입력해 주세요.");
    if (!isValidBirthDate(applicantBirthDate)) throw new PurchaseApplicationError("신청하는 분의 생년월일을 확인해 주세요.");
  }

  const previous = open ? parseBusinessDocuments(open.documents) : [];
  if (open && nextDocuments.length === 0) throw new PurchaseApplicationError("바꿀 서류를 올려 주세요.");
  const merged = mergeBusinessDocuments(relation, previous, nextDocuments);
  if (merged.missing.length > 0) {
    throw new PurchaseApplicationError(`${merged.missing.map(kind => BUSINESS_DOCUMENT_LABELS[kind]).join(", ")}을 올려 주세요.`);
  }
  const documents = await verifyUploadedDocuments(user.id, merged.documents);
  const fields = {
    ...orderFields,
    applicant_relation: relation,
    applicant_name: relation === "self" ? null : applicantName,
    applicant_birth_date: relation === "self" ? null : applicantBirthDate,
    documents: documents as unknown as Json,
    status: "reviewing",
    reject_reason: null,
    submitted_at: now,
    updated_at: now,
  };
  const saved = open
    ? await db.from(TABLE).update(fields).eq("id", open.id).eq("status", "rejected").select("*").maybeSingle()
    : await db.from(TABLE).insert({ ...fields, ...orderFields!, user_id: user.id }).select("*").single();
  if (saved.error?.code === "23505") {
    throw new PurchaseApplicationError(saved.error.message.includes("open_slug")
      ? "이미 사용 중인 주소예요. 다른 주소를 입력해 주세요."
      : "이미 진행 중인 신청이 있어요. 내 메뉴판에서 확인해 주세요.", 409);
  }
  if (saved.error) throw new PurchaseApplicationError("신청을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  if (!saved.data) throw new PurchaseApplicationError("신청 상태가 바뀌었어요. 새로고침해 주세요.", 409);

  const kept = new Set(documents.map(document => document.path));
  await removeDocumentFiles(previous.map(document => document.path).filter(path => !kept.has(path)));
  await notifyAdmins(saved.data.id);
  return saved.data;
}

export async function cancelPurchaseApplication(userId: string) {
  const { data, error } = await createAdminClient().from(TABLE)
    .update({ status: "cancelled", updated_at: new Date().toISOString() })
    .eq("user_id", userId).in("status", [...OPEN_APPLICATION_STATUSES]).select("id, documents").maybeSingle();
  if (error) throw new PurchaseApplicationError("신청을 취소하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  if (data) await clearDocuments(data);
}

/** 결제가 끝난 신청을 닫는다. 실패해도 이미 만든 메뉴판에는 영향을 주지 않는다. */
export async function completePurchaseApplication(userId: string, slug: string, menuSiteId: string) {
  try {
    const { data, error } = await createAdminClient().from(TABLE)
      .update({ status: "completed", menu_site_id: menuSiteId, updated_at: new Date().toISOString() })
      .eq("user_id", userId).eq("slug", slug).in("status", [...OPEN_APPLICATION_STATUSES]).select("id, documents").maybeSingle();
    if (error) throw new Error(error.message);
    if (data) await clearDocuments(data);
  } catch (error) {
    console.error("[purchase-application] completion failed", error instanceof Error ? error.message : "unknown");
  }
}

/** 서류를 볼 수 있는 5분짜리 주소. 부르기 전에 신청한 사람이거나 관리자인지 확인해야 한다. */
export async function signBusinessDocuments(application: Pick<PurchaseApplicationRow, "documents">) {
  const documents = parseBusinessDocuments(application.documents);
  if (documents.length === 0) return [];
  const { data } = await storage().createSignedUrls(documents.map(document => document.path), BUSINESS_DOCUMENT_SIGNED_URL_SECONDS);
  const urls = new Map((data ?? []).filter(item => item.path && !item.error).map(item => [item.path, item.signedUrl]));
  return documents.map(({ kind, name, type, size, path }) => ({ kind, name, type, size, url: urls.get(path) ?? null }));
}

export async function requirePurchaseApplicationAdmin() {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) throw new PurchaseApplicationError("관리자 로그인이 필요해요.", 401);
  const { data, error } = await db.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
  if (error || !data) throw new PurchaseApplicationError("관리자 권한이 필요해요.", 403);
  return user.id;
}

/** 오래 기다린 신청부터 보여 준다. */
export async function loadPurchaseApplicationQueue(status: Extract<PurchaseApplicationStatus, "reviewing" | "approved" | "rejected">, page = 1) {
  await requirePurchaseApplicationAdmin();
  const count = (value: string) => createAdminClient().from(TABLE).select("id", { count: "exact", head: true }).eq("status", value);
  const [reviewing, approved, rejected, list] = await Promise.all([count("reviewing"), count("approved"), count("rejected"), createAdminClient().from(TABLE)
    .select("id, status, representative_name, applicant_relation, applicant_name, submitted_at, order_payload, slug, business_profiles(business_name)")
    .eq("status", status).order("submitted_at").order("id").range((page - 1) * 50, page * 50 - 1)]);
  if (list.error || reviewing.error || approved.error || rejected.error) throw new PurchaseApplicationError("신청 목록을 불러오지 못했어요.", 500);
  return {
    rows: list.data.map(({ order_payload, business_profiles, ...row }) => ({ ...row, businessName: business_profiles?.business_name || getMenuName({ order_payload, slug: row.slug }) })),
    counts: { reviewing: reviewing.count ?? 0, approved: approved.count ?? 0, rejected: rejected.count ?? 0 },
  };
}

export async function loadPurchaseApplicationDetail(id: string) {
  await requirePurchaseApplicationAdmin();
  const { data, error } = await createAdminClient().from(TABLE).select("*, business_profiles(business_name, opening_date, business_status)").eq("id", id).maybeSingle();
  if (error || !data) throw new PurchaseApplicationError("신청을 불러오지 못했어요.", 404);
  return { application: data, documents: await signBusinessDocuments(data) };
}

const REVIEW_ERRORS: Record<string, string> = {
  APPLICATION_ADMIN_REQUIRED: "관리자 권한이 필요해요.",
  APPLICATION_NOT_FOUND: "신청을 찾을 수 없어요.",
  APPLICATION_NOT_REVIEWING: "이미 처리했거나 취소된 신청이에요. 새로고침해 주세요.",
  APPLICATION_BUSINESS_CHANGED: "신청한 뒤 사업자 정보가 바뀌었어요. 반려하고 다시 신청하도록 안내해 주세요.",
  APPLICATION_REASON_REQUIRED: "반려 이유를 입력해 주세요.",
};

export async function reviewPurchaseApplication(id: string, decision: { approve: true } | { approve: false; reason: string }) {
  const reviewerId = await requirePurchaseApplicationAdmin();
  const reason = decision.approve ? "" : decision.reason.trim();
  if (!decision.approve && (!reason || reason.length > APPLICATION_REJECT_REASON_MAX)) {
    throw new PurchaseApplicationError(`반려 이유를 ${APPLICATION_REJECT_REASON_MAX}자 안으로 입력해 주세요.`);
  }
  const { data, error } = await createAdminClient().rpc("review_business_purchase_application", {
    p_application_id: id, p_reviewer_id: reviewerId, p_approve: decision.approve, ...(decision.approve ? {} : { p_reason: reason }),
  });
  if (error || !data) {
    const known = Object.entries(REVIEW_ERRORS).find(([code]) => error?.message.includes(code))?.[1];
    throw new PurchaseApplicationError(known ?? "처리하지 못했어요. 잠시 후 다시 시도해 주세요.", known ? 409 : 500);
  }

  if (decision.approve) await clearDocuments(data);
  const menuName = getMenuName(data);
  const notification = await createInAppNotificationOnce({
    userId: data.user_id,
    eventType: "purchase_application_reviewed",
    title: decision.approve ? "확인이 끝났어요. 결제만 남았어요" : "서류를 다시 보내 주세요",
    message: decision.approve ? `${menuName} 신청을 내 메뉴판에서 결제하면 바로 시작할 수 있어요.` : `${menuName} 신청: ${reason}`,
    href: "/mypage?tab=menus",
    periodKey: `purchase_application:${data.id}:${data.reviewed_at}`,
  });
  if (!notification.ok) console.error("[purchase-application] notification failed", notification.error);
  const emailed = await sendEmail(await getAccountEmail(data.user_id), decision.approve
    ? buildApplicationApprovedEmail(getOrigin(), menuName)
    : buildApplicationRejectedEmail(getOrigin(), menuName, reason));
  return { emailed };
}

/** 매일 한 번: 기간이 지난 신청 닫기, 7일째 안내 메일, 남은 서류 파일 지우기. */
export async function cleanPurchaseApplications() {
  const db = createAdminClient();
  const now = new Date().toISOString();
  const counts = { expired: 0, reminded: 0, cleared: 0, orphaned: 0 };
  const check = <T>(result: { data: T | null; error: { message: string } | null }) => {
    if (result.error || !result.data) throw new Error(result.error?.message ?? "No data");
    return result.data;
  };

  // 승인 뒤 결제하지 않았거나, 반려 뒤 서류를 다시 보내지 않은 신청
  const expired = [
    ...check(await db.from(TABLE).update({ status: "expired", updated_at: now }).eq("status", "approved").lt("approved_until", now).select("id")),
    ...check(await db.from(TABLE).update({ status: "expired", updated_at: now }).eq("status", "rejected").lt("reviewed_at", daysAgo(APPLICATION_KEEP_DAYS)).select("id")),
  ];
  counts.expired = expired.length;

  const waiting = check(await db.from(TABLE).select("*").eq("status", "approved").is("reminder_sent_at", null)
    .lt("reviewed_at", daysAgo(APPLICATION_REMINDER_DAYS)).limit(50));
  for (const application of waiting) {
    // 먼저 표시해 두어 같은 메일이 두 번 가지 않게 한다.
    const claimed = check(await db.from(TABLE).update({ reminder_sent_at: now }).eq("id", application.id).eq("status", "approved").is("reminder_sent_at", null).select("id"));
    if (claimed.length === 0) continue;
    const email = buildApplicationReminderEmail(getOrigin(), getMenuName(application), formatKoreanDate(application.approved_until));
    if (await sendEmail(await getAccountEmail(application.user_id), email)) counts.reminded++;
  }

  const finished = check(await db.from(TABLE).select("id, documents").in("status", ["approved", "completed", "cancelled", "expired"]).neq("documents", "[]").limit(200));
  for (const application of finished) if (await clearDocuments(application)) counts.cleared++;

  // 올리기만 하고 신청에 쓰지 않은 파일은 하루 뒤 지운다.
  const folders = check(await storage().list("", { limit: 1000 }));
  const since = Date.now() - DAY_MS;
  for (const folder of folders) {
    const files = check(await storage().list(folder.name, { limit: 1000 }));
    const old = files.filter(file => file.created_at && new Date(file.created_at).getTime() < since).map(file => `${folder.name}/${file.name}`);
    if (old.length === 0) continue;
    const used = new Set(check(await db.from(TABLE).select("documents").eq("user_id", folder.name))
      .flatMap(row => parseBusinessDocuments(row.documents).map(document => document.path)));
    const unused = old.filter(path => !used.has(path));
    if (unused.length > 0 && await removeDocumentFiles(unused)) counts.orphaned += unused.length;
  }
  return counts;
}
