import Link from "next/link";
import { redirect } from "next/navigation";

import { deleteInquiryReplyAction, replyInquiryAction, updateInquiryStatusAction } from "@/app/admin/actions";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import { getInquiryCategoryLabel, type InquiryCategory } from "@/lib/inquiries";
import { parseInquiryAttachments } from "@/lib/inquiry-attachments";
import { signInquiryAttachments } from "@/lib/server/inquiry-attachment-service";
import { getPublicMenuUrl } from "@/lib/menu-url";
import { getTemplateDisplayName } from "@/lib/templates";
import { Badge } from "@/app/components/ui/badge";

type SearchParams = Promise<{
  error?: string;
  message?: string;
  inquiryPage?: string;
  inquiryStatus?: string;
  inquiryId?: string;
}>;

type MenuSite = Pick<
  Database["public"]["Tables"]["menu_sites"]["Row"],
  "id" | "name" | "slug" | "user_id" | "template_key" | "status" | "created_at"
>;

type Inquiry = Pick<
  Database["public"]["Tables"]["inquiries"]["Row"],
  "id" | "title" | "message" | "status" | "user_id" | "admin_reply" | "replied_at" | "created_at" | "updated_at"
> & {
  category?: InquiryCategory | null;
};

type CountResult = {
  count: number;
  error: string | null;
};

const inquiryPageSize = 10;
const inquiryStatusFilters = [
  { value: "all", label: "전체" },
  { value: "open", label: "접수됨" },
  { value: "answered", label: "답변 완료" },
  { value: "closed", label: "종료" },
] as const;

type InquiryStatusFilter = (typeof inquiryStatusFilters)[number]["value"];

function normalizeInquiryStatusFilter(value?: string): InquiryStatusFilter {
  if (value === "open" || value === "answered" || value === "closed") {
    return value;
  }

  return "all";
}

function normalizePage(value?: string) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

function formatDate(date: string | null) {
  if (!date) {
    return "-";
  }

  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

function getStatusClassName(status: string) {
  const classes: Record<string, string> = {
    draft: "bg-amber-50 text-amber-700",
    published: "bg-emerald-50 text-emerald-700",
    archived: "bg-zinc-100 text-zinc-600",
    open: "bg-amber-50 text-amber-700",
    answered: "bg-emerald-50 text-emerald-700",
    closed: "bg-zinc-100 text-zinc-600",
  };

  return classes[status] ?? "bg-zinc-100 text-zinc-600";
}

function getInquiryStatusLabel(status: string) {
  const labels: Record<string, string> = {
    open: "접수됨",
    answered: "답변 완료",
    closed: "종료",
  };

  return labels[status] ?? status;
}

function getNoticeMessage(message?: string) {
  if (message === "inquiry-answered") {
    return "문의 답변이 저장되었습니다.";
  }

  if (message === "inquiry-reply-deleted") {
    return "문의 답변이 삭제되었습니다.";
  }

  if (message === "inquiry-status-updated") {
    return "문의 상태가 변경되었습니다.";
  }

  return null;
}

function getErrorMessage(error?: string) {
  return error ? decodeURIComponent(error) : null;
}

function getAdminActionButtonClassName(tone: "primary" | "secondary" | "danger") {
  if (tone === "primary") {
    return "site-button site-button-primary";
  }

  if (tone === "danger") {
    return "site-button site-button-outline-danger";
  }

  return "site-button site-button-secondary";
}

async function getTableCount(
  supabase: Awaited<ReturnType<typeof createClient>>,
  table: "menu_sites" | "inquiries" | "orders" | "payments" | "service_entitlements",
  filters?: (query: ReturnType<typeof supabase.from>) => unknown
): Promise<CountResult> {
  let query = supabase.from(table).select("*", { count: "exact", head: true });

  if (filters) {
    query = filters(query) as typeof query;
  }

  const { count, error } = await query;

  return {
    count: count ?? 0,
    error: error?.message ?? null,
  };
}

export default async function AdminPage({ searchParams }: { searchParams: SearchParams }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in?next=/admin");
  }

  const { data: adminUser, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id, memo, created_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError || !adminUser) {
    return (
      <>
        <OfficialSiteNavbar />
        <main className="site-gutter min-h-screen bg-zinc-950 py-16 text-white">
          <div className="mx-auto flex min-h-[calc(100vh-12rem)] w-full max-w-2xl flex-col justify-center">
            <section className="rounded-none border border-white/10 bg-white p-8 text-zinc-950 shadow-2xl">
            <p className="mb-4 text-support font-medium uppercase tracking-[0.3em] text-zinc-400">Admin Access</p>
            <h1 className="type-subsection-title">관리자 권한이 필요합니다</h1>
            <p className="mt-4 break-keep text-copy font-medium leading-relaxed text-zinc-500">
              로그인은 되어 있지만 현재 계정이 `admin_users` 테이블에 등록되어 있지 않아 관리자 페이지를 열 수 없습니다.
            </p>

            <div className="mt-8 rounded-none bg-zinc-50 p-5 text-copy font-medium text-zinc-600">
              <p className="mb-2 font-bold text-zinc-950">현재 로그인 계정</p>
              <p>Email: {user.email}</p>
              <p className="break-all">User ID: {user.id}</p>
              {adminError && <p className="mt-4 break-keep text-red-600">admin_users 조회 오류: {adminError.message}</p>}
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/mypage"
                className="site-button site-button-primary flex items-center justify-center"
              >
                마이페이지로 이동
              </Link>
            </div>
            </section>
          </div>
        </main>
      </>
    );
  }

  const { error, message, inquiryPage, inquiryStatus, inquiryId } = await searchParams;
  const errorMessage = getErrorMessage(error);
  const noticeMessage = getNoticeMessage(message);
  const activeInquiryStatus = normalizeInquiryStatusFilter(inquiryStatus);
  const activeInquiryPage = normalizePage(inquiryPage);
  const inquiryFrom = (activeInquiryPage - 1) * inquiryPageSize;
  const inquiryTo = inquiryFrom + inquiryPageSize - 1;

  let inquiriesQuery = supabase
    .from("inquiries")
    .select("id, title, message, status, category, attachments, user_id, admin_reply, replied_at, created_at, updated_at", { count: "exact" });

  if (activeInquiryStatus !== "all") {
    inquiriesQuery = inquiriesQuery.eq("status", activeInquiryStatus);
  }

  const [
    totalMenus,
    publishedMenus,
    draftMenus,
    totalInquiries,
    openInquiries,
    totalOrders,
    totalPayments,
    pendingDeleteEntitlements,
    deletedEntitlements,
    recentMenusResult,
    inquiriesResult,
    recentOrdersResult,
    recentPaymentsResult,
  ] = await Promise.all([
    getTableCount(supabase, "menu_sites"),
    getTableCount(supabase, "menu_sites", (query) => query.eq("status", "published")),
    getTableCount(supabase, "menu_sites", (query) => query.eq("status", "draft")),
    getTableCount(supabase, "inquiries"),
    getTableCount(supabase, "inquiries", (query) => query.eq("status", "open")),
    getTableCount(supabase, "orders"),
    getTableCount(supabase, "payments"),
    getTableCount(supabase, "service_entitlements", (query) => query.eq("status", "pending_delete")),
    getTableCount(supabase, "service_entitlements", (query) => query.eq("status", "deleted")),
    supabase
      .from("menu_sites")
      .select("id, name, slug, user_id, template_key, status, created_at")
      .order("created_at", { ascending: false })
      .limit(8),
    inquiriesQuery.order("created_at", { ascending: false }).range(inquiryFrom, inquiryTo),
    supabase.from("orders").select("id, menu_site_id, customer_name, status, total_amount, created_at").order("created_at", { ascending: false }).limit(5),
    supabase.from("payments").select("id, user_id, order_id, status, amount, created_at").order("created_at", { ascending: false }).limit(5),
  ]);

  let effectiveInquiriesData = inquiriesResult.data;
  let effectiveInquiriesCount = inquiriesResult.count;
  let effectiveInquiriesError = inquiriesResult.error;

  if (inquiriesResult.error?.code === "42703") {
    let fallbackInquiriesQuery = supabase
      .from("inquiries")
      .select("id, title, message, status, user_id, admin_reply, replied_at, created_at, updated_at", { count: "exact" });

    if (activeInquiryStatus !== "all") {
      fallbackInquiriesQuery = fallbackInquiriesQuery.eq("status", activeInquiryStatus);
    }

    const fallbackInquiriesResult = await fallbackInquiriesQuery
      .order("created_at", { ascending: false })
      .range(inquiryFrom, inquiryTo);

    effectiveInquiriesData = fallbackInquiriesResult.data as typeof effectiveInquiriesData;
    effectiveInquiriesCount = fallbackInquiriesResult.count;
    effectiveInquiriesError = fallbackInquiriesResult.error;
  }

  const recentMenus = (recentMenusResult.data ?? []) as MenuSite[];
  const inquiries = (effectiveInquiriesData ?? []) as Inquiry[];
  const recentOrders = recentOrdersResult.data ?? [];
  const recentPayments = recentPaymentsResult.data ?? [];
  const inquiryTotalCount = effectiveInquiriesCount ?? 0;
  const inquiryTotalPages = Math.max(1, Math.ceil(inquiryTotalCount / inquiryPageSize));
  const selectedInquiryId = inquiryId ?? null;
  const selectedInquiry = inquiries.find((inquiry) => inquiry.id === selectedInquiryId) ?? null;
  // 첨부 사진은 비공개 버킷이라 고른 문의의 사진만 1시간 서명 주소로 보여 준다.
  const selectedAttachments = selectedInquiry
    ? await signInquiryAttachments(parseInquiryAttachments((selectedInquiry as Inquiry & { attachments?: unknown }).attachments))
    : [];

  const metricCards = [
    { label: "전체 메뉴판 수", value: totalMenus.count, error: totalMenus.error },
    { label: "published 메뉴판 수", value: publishedMenus.count, error: publishedMenus.error },
    { label: "draft 메뉴판 수", value: draftMenus.count, error: draftMenus.error },
    { label: "전체 문의 수", value: totalInquiries.count, error: totalInquiries.error },
    { label: "답변 대기 문의 수", value: openInquiries.count, error: openInquiries.error },
    { label: "전체 주문 수", value: totalOrders.count, error: totalOrders.error },
    { label: "전체 결제 수", value: totalPayments.count, error: totalPayments.error },
    { label: "삭제 예정 이용권", value: pendingDeleteEntitlements.count, error: pendingDeleteEntitlements.error },
    { label: "삭제 완료 이용권", value: deletedEntitlements.count, error: deletedEntitlements.error },
  ];

  return (
    <>
      <ActionFeedbackToast message={noticeMessage} tone="success" eventKey={{ noticeMessage }} />
      <ActionFeedbackToast message={errorMessage} tone="error" />
      <OfficialSiteNavbar />
      <main className="site-gutter min-h-screen bg-zinc-950 py-16 text-white">
      <div className="mx-auto w-full max-w-7xl">
        <header className="mb-12 flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end">
          <div>
            <Link href="/" className="mb-6 inline-block text-copy font-medium text-white/50 hover:text-white">
              ArtiMenu
            </Link>
            <p className="mb-4 text-support font-medium uppercase tracking-[0.3em] text-[#F8E731]">Admin Dashboard</p>
            <h1 className="type-page-title">운영자 관리자 페이지</h1>
            <p className="type-page-description mt-4 text-white/60">
              전체 메뉴판, 문의, 주문, 결제 현황을 Supabase 데이터로 확인합니다.
            </p>
          </div>

          <div className="site-action-row">
            <Link href="/admin/announcements" className="site-button site-button-secondary">공지사항 관리</Link>
            <Link href="/admin/alimtalk-refunds" className="site-button site-button-secondary">알림톡 환불 관리</Link>
            <Link
              href="/mypage"
              className="site-button site-button-outline"
            >
              마이페이지
            </Link>
          </div>
        </header>

        {errorMessage && (
          <div className="mb-6 rounded-none border border-red-400/20 bg-red-400/10 p-5 text-copy font-medium text-red-100">
            {errorMessage}
          </div>
        )}

        <section className="mb-8 rounded-none border border-white/10 bg-white/5 p-8">
          <p className="mb-2 text-support font-medium uppercase tracking-[0.24em] text-white/40">Signed In Admin</p>
          <h2 className="type-subsection-title">{user.email}</h2>
          <div className="mt-4 grid gap-2 text-copy font-medium text-white/50 md:grid-cols-2">
            <p className="break-all">User ID: {user.id}</p>
            <p>Admin memo: {adminUser.memo ?? "none"}</p>
          </div>
        </section>

        <section className="mb-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {metricCards.map((metric) => (
            <article key={metric.label} className="rounded-none border border-white/10 bg-white p-6 text-zinc-950 shadow-2xl shadow-black/10">
              <p className="mb-3 break-keep text-copy font-medium text-zinc-500">{metric.label}</p>
              <p className="type-metric">{metric.value.toLocaleString("ko-KR")}</p>
              {metric.error && <p className="mt-3 break-keep text-support font-medium leading-relaxed text-red-600">{metric.error}</p>}
            </article>
          ))}
        </section>

        <section className="mb-8 grid gap-6 xl:grid-cols-[1.1fr_1fr]">
          <article className="rounded-none border border-white/10 bg-white p-7 text-zinc-950 shadow-2xl shadow-black/10">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <p className="mb-3 text-support font-medium uppercase tracking-[0.24em] text-zinc-400">Recent Menu Sites</p>
                <h2 className="type-subsection-title">최근 메뉴판</h2>
              </div>
            </div>

            {recentMenusResult.error && <AdminError message={recentMenusResult.error.message} />}

            {recentMenus.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-copy">
                  <thead className="border-b border-zinc-100 text-support uppercase tracking-[0.16em] text-zinc-400">
                    <tr>
                      <th className="py-3 pr-4">name</th>
                      <th className="py-3 pr-4">메뉴판 주소</th>
                      <th className="py-3 pr-4">owner user_id</th>
                      <th className="py-3 pr-4">template</th>
                      <th className="py-3 pr-4">status</th>
                      <th className="py-3">created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {recentMenus.map((site) => (
                      <tr key={site.id}>
                        <td className="py-4 pr-4 font-bold">{site.name}</td>
                        <td className="py-4 pr-4">
                          <Link href={getPublicMenuUrl(site.slug)} className="font-bold text-zinc-500 hover:text-zinc-950 hover:underline">
                            {getPublicMenuUrl(site.slug)}
                          </Link>
                        </td>
                        <td className="max-w-[180px] truncate py-4 pr-4 font-mono text-support text-zinc-400">{site.user_id}</td>
                        <td className="py-4 pr-4 text-support font-medium text-zinc-500">{getTemplateDisplayName(site.template_key)}</td>
                        <td className="py-4 pr-4">
                          <Badge>{site.status}</Badge>
                        </td>
                        <td className="py-4 text-zinc-500">{formatDate(site.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState title="아직 메뉴판이 없습니다" description="고객이 메뉴판을 생성하면 이곳에 표시됩니다." />
            )}
          </article>

          <article className="rounded-none border border-white/10 bg-white p-7 text-zinc-950 shadow-2xl shadow-black/10">
            <div className="mb-6">
              <p className="mb-3 text-support font-medium uppercase tracking-[0.24em] text-zinc-400">Inquiry Board</p>
              <h2 className="type-subsection-title">문의 게시판</h2>
              <p className="mt-2 text-copy font-medium text-zinc-500">
                {activeInquiryPage}/{inquiryTotalPages} 페이지 · 총 {inquiryTotalCount.toLocaleString("ko-KR")}개
              </p>
            </div>

            <div className="mb-5 flex flex-wrap gap-2">
              {inquiryStatusFilters.map((filter) => {
                const isActive = activeInquiryStatus === filter.value;
                const href =
                  filter.value === "all"
                    ? "/admin?inquiryPage=1"
                    : `/admin?inquiryStatus=${filter.value}&inquiryPage=1`;

                return (
                  <Link
                    key={filter.value}
                    href={href}
                    className={`site-button ${isActive ? "site-button-primary" : "site-button-secondary"}`}
                  >
                    {filter.label}
                  </Link>
                );
              })}
            </div>

            {effectiveInquiriesError && <AdminError message={effectiveInquiriesError.message} />}

            {inquiries.length > 0 ? (
              <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
                <div className="overflow-hidden rounded-none border border-zinc-100">
                  <div className="divide-y divide-zinc-100">
                    {inquiries.map((inquiry, index) => {
                      const isSelected = inquiry.id === selectedInquiryId;
                      const pageHref = `/admin?inquiryStatus=${activeInquiryStatus}&inquiryPage=${activeInquiryPage}&inquiryId=${inquiry.id}`;

                      return (
                        <Link
                          key={inquiry.id}
                          href={pageHref}
                          className={`block p-4 transition-colors ${isSelected ? "bg-zinc-950 text-white" : "bg-white hover:bg-zinc-50"}`}
                        >
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <p className={`text-support font-medium ${isSelected ? "text-white/60" : "text-zinc-400"}`}>#{inquiryFrom + index + 1}</p>
                            <span className={`type-caption rounded-full px-2.5 py-1 ${isSelected ? "bg-white/15 text-white" : getStatusClassName(inquiry.status)}`}>
                              {getInquiryStatusLabel(inquiry.status)}
                            </span>
                          </div>
                          <p className={`type-caption mb-2 w-fit rounded-full px-2.5 py-1 ${isSelected ? "bg-white/10 text-white/75" : "bg-zinc-100 text-zinc-500"}`}>
                            {getInquiryCategoryLabel(inquiry.category)}
                          </p>
                          <h3 className="type-item-title line-clamp-1">{inquiry.title}</h3>
                          <p className={`mt-2 line-clamp-1 break-all text-support font-medium ${isSelected ? "text-white/55" : "text-zinc-400"}`}>
                            {inquiry.user_id}
                          </p>
                          <p className={`mt-1 text-support font-medium ${isSelected ? "text-white/55" : "text-zinc-400"}`}>{formatDate(inquiry.created_at)}</p>
                        </Link>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-zinc-100 bg-zinc-50 p-4">
                    {activeInquiryPage > 1 ? (
                      <Link
                        href={`/admin?inquiryStatus=${activeInquiryStatus}&inquiryPage=${activeInquiryPage - 1}`}
                        className={getAdminActionButtonClassName("secondary")}
                      >
                        이전
                      </Link>
                    ) : (
                <button type="button" disabled className="site-button site-button-outline">
                        이전
                </button>
                    )}
                    <span className="text-copy font-medium text-zinc-500">
                      {activeInquiryPage}/{inquiryTotalPages}
                    </span>
                    {activeInquiryPage < inquiryTotalPages ? (
                      <Link
                        href={`/admin?inquiryStatus=${activeInquiryStatus}&inquiryPage=${activeInquiryPage + 1}`}
                        className={getAdminActionButtonClassName("secondary")}
                      >
                        다음
                      </Link>
                    ) : (
                <button type="button" disabled className="site-button site-button-outline">
                        다음
                </button>
                    )}
                  </div>
                </div>

                {selectedInquiry ? (
                  <div className="rounded-none border border-zinc-100 bg-zinc-50 p-5">
                    <div className="mb-4 flex flex-col justify-between gap-3 md:flex-row md:items-start">
                      <div>
                        <h3 className="type-content-title">{selectedInquiry.title}</h3>
                        <p className="mt-2 break-all text-support font-medium text-zinc-400">user_id: {selectedInquiry.user_id}</p>
                        <p className="mt-1 text-support font-medium text-zinc-400">유형 {getInquiryCategoryLabel(selectedInquiry.category)}</p>
                        <p className="mt-1 text-support font-medium text-zinc-400">작성일 {formatDate(selectedInquiry.created_at)}</p>
                        <p className="mt-1 text-support font-medium text-zinc-400">수정일 {formatDate(selectedInquiry.updated_at)}</p>
                      </div>
                      <Badge>
                        {getInquiryStatusLabel(selectedInquiry.status)}
                      </Badge>
                    </div>

                    <div className="mb-4 rounded-none bg-white p-5">
                      <p className="whitespace-pre-wrap break-keep text-copy font-medium leading-relaxed text-zinc-600">{selectedInquiry.message}</p>
                      {selectedAttachments.length > 0 ? (
                        <ul className="mt-4 flex flex-wrap gap-3" aria-label={`첨부 사진 ${selectedAttachments.length}장`}>
                          {selectedAttachments.map((attachment, index) => (
                            <li key={attachment.path}>
                              {attachment.url ? (
                                <a href={attachment.url} target="_blank" rel="noopener noreferrer" className="block" aria-label={`첨부 사진 ${index + 1} 크게 보기 (새 창)`}>
                                  {/* eslint-disable-next-line @next/next/no-img-element -- private signed URL, not optimisable */}
                                  <img src={attachment.url} alt={attachment.name} loading="lazy" className="h-28 w-28 border border-zinc-200 object-cover" />
                                </a>
                              ) : (
                                <span className="text-support font-medium text-zinc-400">사진을 불러오지 못했어요</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>

                    <form action={updateInquiryStatusAction} className="mb-4 rounded-none border border-zinc-200 bg-white p-4">
                      <input type="hidden" name="inquiryId" value={selectedInquiry.id} />
                      <label htmlFor={`inquiry-status-${selectedInquiry.id}`} className="mb-2 block text-support font-medium uppercase tracking-[0.16em] text-zinc-400">
                        status
                      </label>
                      <div className="flex flex-col gap-3 sm:flex-row">
                        <select
                          id={`inquiry-status-${selectedInquiry.id}`}
                          name="status"
                          defaultValue={selectedInquiry.status}
                          className="min-h-11 flex-1 rounded-none border border-zinc-200 bg-white px-4 py-3 text-copy font-semibold text-zinc-900 outline-none transition focus:border-zinc-950"
                        >
                          <option value="open">접수됨</option>
                          <option value="answered">답변 완료</option>
                          <option value="closed">종료</option>
                        </select>
                        <button type="submit" className={getAdminActionButtonClassName("secondary")}>
                          상태 변경
                        </button>
                      </div>
                    </form>

                    <form action={replyInquiryAction} className="space-y-3">
                      <input type="hidden" name="inquiryId" value={selectedInquiry.id} />
                      <label htmlFor={`admin-reply-${selectedInquiry.id}`} className="block text-support font-medium uppercase tracking-[0.16em] text-zinc-400">
                        admin reply
                      </label>
                      <textarea
                        id={`admin-reply-${selectedInquiry.id}`}
                        name="admin_reply"
                        defaultValue={selectedInquiry.admin_reply ?? ""}
                        rows={6}
                        className="w-full rounded-none border border-zinc-200 bg-white px-4 py-3 text-copy font-semibold text-zinc-900 outline-none transition focus:border-zinc-950"
                        placeholder="관리자 답변을 입력하세요."
                      />
                      {selectedInquiry.replied_at && <p className="text-support font-medium text-zinc-400">마지막 답변일 {formatDate(selectedInquiry.replied_at)}</p>}
                      <button
                        type="submit"
                        className={getAdminActionButtonClassName("primary")}
                      >
                        답변 저장/수정
                      </button>
                    </form>

                    {selectedInquiry.admin_reply && (
                      <form action={deleteInquiryReplyAction} className="mt-3">
                        <input type="hidden" name="inquiryId" value={selectedInquiry.id} />
                        <button
                          type="submit"
                          className={getAdminActionButtonClassName("danger")}
                        >
                          답변 삭제
                        </button>
                      </form>
                    )}
                  </div>
                ) : (
                  <EmptyState title="문의를 선택하세요" description="왼쪽 리스트에서 문의를 선택하면 제목, 내용, 답변 입력 영역이 표시됩니다." />
                )}
              </div>
            ) : (
              <EmptyState title="아직 문의가 없습니다" description="고객 문의가 등록되면 이곳에 표시됩니다." />
            )}
          </article>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <article className="rounded-none border border-white/10 bg-white p-7 text-zinc-950 shadow-2xl shadow-black/10">
            <p className="mb-3 text-support font-medium uppercase tracking-[0.24em] text-zinc-400">Orders</p>
            <h2 className="type-subsection-title mb-5">최근 주문</h2>
            {recentOrdersResult.error ? (
              <AdminError message={recentOrdersResult.error.message} />
            ) : recentOrders.length > 0 ? (
              <pre className="overflow-x-auto rounded-none bg-zinc-50 p-4 text-support text-zinc-600">{JSON.stringify(recentOrders, null, 2)}</pre>
            ) : (
              <EmptyState title="주문 데이터가 없습니다" description="orders 테이블에 데이터가 생기면 이곳에 표시됩니다." />
            )}
          </article>

          <article className="rounded-none border border-white/10 bg-white p-7 text-zinc-950 shadow-2xl shadow-black/10">
            <p className="mb-3 text-support font-medium uppercase tracking-[0.24em] text-zinc-400">Payments</p>
            <h2 className="type-subsection-title mb-5">최근 결제</h2>
            {recentPaymentsResult.error ? (
              <AdminError message={recentPaymentsResult.error.message} />
            ) : recentPayments.length > 0 ? (
              <pre className="overflow-x-auto rounded-none bg-zinc-50 p-4 text-support text-zinc-600">{JSON.stringify(recentPayments, null, 2)}</pre>
            ) : (
              <EmptyState title="결제 데이터가 없습니다" description="payments 테이블에 데이터가 생기면 이곳에 표시됩니다." />
            )}
          </article>
        </section>
      </div>
      </main>
    </>
  );
}

function AdminError({ message }: { message: string }) {
  return <div className="site-notice site-notice-error mb-5 p-4 text-copy font-medium">{message}</div>;
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-none border border-dashed border-zinc-200 bg-zinc-50 p-8 text-center">
      <h3 className="type-content-title">{title}</h3>
      <p className="mx-auto mt-3 max-w-md break-keep text-copy font-medium leading-relaxed text-zinc-500">{description}</p>
    </div>
  );
}
