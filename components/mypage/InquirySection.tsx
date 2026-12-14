import Link from "next/link";

import { ChevronDown, ChevronLeft, ChevronRight } from "@/app/components/ui/site-arrow";
import { MessageSquare, Search } from "@/app/components/ui/site-icon";
import { deleteInquiryAction } from "@/app/mypage/inquiries/actions";
import { AmNotice, amButtonClass } from "@/components/renewal";
import AmConfirmAction from "@/components/renewal/AmConfirmAction";
import { AmPill, AmPoints, AmScope, AmSectionTitle, AmSegTabs, type AmPillTone } from "@/components/renewal/account";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import { getInquiryCategoryLabel, type InquiryCategory } from "@/lib/inquiries";
import type { InquiryAttachmentView } from "@/lib/inquiry-attachments";
import type { Database } from "@/lib/supabase/types";

import { InquiryCreateDialog, InquiryEditDialog } from "./InquiryDialogs";

export type InquirySectionInquiry = Pick<
  Database["public"]["Tables"]["inquiries"]["Row"],
  "id" | "title" | "message" | "status" | "admin_reply" | "replied_at" | "created_at" | "updated_at"
> & {
  category?: InquiryCategory | null;
  /** 서명 주소가 붙은 첨부 사진 (없으면 빈 배열). */
  attachments?: InquiryAttachmentView[];
};

/** 문의에 붙은 사진 줄. 누르면 새 창에서 원래 크기로 열린다. */
export function InquiryAttachmentList({ attachments }: { attachments?: InquiryAttachmentView[] }) {
  if (!attachments || attachments.length === 0) return null;
  return (
    <ul className="am-inq-photos" aria-label={`첨부 사진 ${attachments.length}장`}>
      {attachments.map((attachment, index) => (
        <li key={attachment.path}>
          {attachment.url ? (
            <a href={attachment.url} target="_blank" rel="noopener noreferrer" aria-label={`첨부 사진 ${index + 1} 크게 보기 (새 창)`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- private signed URL, not optimisable */}
              <img src={attachment.url} alt={attachment.name} loading="lazy" width={attachment.width} height={attachment.height} />
            </a>
          ) : <span className="am-inq-attach-missing">사진을 불러오지 못했어요</span>}
        </li>
      ))}
    </ul>
  );
}

export const inquiryPageSize = 10;
export type InquiryStatusFilter = "all" | InquirySectionInquiry["status"];

type InquirySectionProps = {
  inquiries: InquirySectionInquiry[];
  activeInquiryPage: number;
  inquiryTotalPages: number;
  inquiryTotalCount: number;
  noticeMessage: string | null;
  errorMessage: string | null;
  inquiriesErrorMessage?: string | null;
  paginationBasePath: string;
  returnToPath: string;
  inquiryQuery?: string;
  inquiryStatus?: InquiryStatusFilter;
};

export function normalizeInquiryPage(value?: string | string[]) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const page = Number(rawValue);

  return Number.isInteger(page) && page > 0 ? page : 1;
}

export function normalizeInquiryQuery(value?: string | string[]) {
  const rawValue = Array.isArray(value) ? value[0] : value;

  return (rawValue ?? "").trim().slice(0, 60);
}

export function normalizeInquiryStatus(value?: string | string[]): InquiryStatusFilter {
  const rawValue = Array.isArray(value) ? value[0] : value;

  return rawValue === "open" || rawValue === "answered" || rawValue === "closed" ? rawValue : "all";
}

export function getInquiryNoticeMessage(message?: string | string[]) {
  const value = Array.isArray(message) ? message[0] : message;

  if (value === "inquiry-created") {
    return "문의가 등록되었습니다.";
  }

  if (value === "inquiry-updated") {
    return "문의가 수정되었습니다.";
  }

  if (value === "inquiry-deleted") {
    return "문의가 삭제되었습니다.";
  }

  return null;
}

export function getInquiryErrorMessage(error?: string | string[]) {
  const value = Array.isArray(error) ? error[0] : error;

  if (!value) {
    return null;
  }

  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

const STATUS_LABELS: Record<InquirySectionInquiry["status"], string> = {
  open: "접수됨",
  answered: "답변 완료",
  closed: "종료됨",
};

const STATUS_TONES: Record<InquirySectionInquiry["status"], AmPillTone> = {
  open: "warning",
  answered: "success",
  closed: "neutral",
};

const STATUS_FILTERS: { value: InquiryStatusFilter; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "open", label: "접수됨" },
  { value: "answered", label: "답변 완료" },
  { value: "closed", label: "종료됨" },
];

const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Seoul",
});

/** "2026.12.02 14:20" (Seoul time). */
function formatDate(date: string | null) {
  if (!date) return "-";
  const value = new Date(date);
  if (!Number.isFinite(value.getTime())) return "-";
  const parts = Object.fromEntries(dateFormatter.formatToParts(value).map(part => [part.type, part.value]));
  return `${parts.year}.${parts.month}.${parts.day} ${parts.hour}:${parts.minute}`;
}

function createHref(basePath: string, params: Record<string, string | number | null | undefined>) {
  const [pathname, queryString] = basePath.split("?");
  const searchParams = new URLSearchParams(queryString ?? "");

  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === "") {
      searchParams.delete(key);
    } else {
      searchParams.set(key, String(value));
    }
  }

  const query = searchParams.toString();

  return query ? `${pathname}?${query}` : pathname;
}

/**
 * 문의 내역 (2026-12-04 renewal, Inq / InqMobile / InqDialogs canvas). One white card lists the inquiries, one per
 * line; a line opens in place with the question as text and the ArtiMenu answer in the only gray box. Writing and
 * editing open dialogs, deleting asks once. Queries, field names and server actions are unchanged.
 */
export function InquirySection({
  inquiries,
  activeInquiryPage,
  inquiryTotalPages,
  inquiryTotalCount,
  noticeMessage,
  errorMessage,
  inquiriesErrorMessage,
  paginationBasePath,
  returnToPath,
  inquiryQuery = "",
  inquiryStatus = "all",
}: InquirySectionProps) {
  const [filterPathname, filterQueryString] = paginationBasePath.split("?");
  const filterBaseParams = Array.from(new URLSearchParams(filterQueryString ?? "").entries());
  const listHrefParams = {
    inquiryQuery: inquiryQuery || null,
    inquiryStatus: inquiryStatus === "all" ? null : inquiryStatus,
  };
  const filtered = Boolean(inquiryQuery) || inquiryStatus !== "all";

  return (
    <AmScope>
      <ActionFeedbackToast message={noticeMessage} tone="success" eventKey={{ noticeMessage }} />
      <ActionFeedbackToast message={errorMessage} tone="error" />

      {errorMessage ? <AmNotice tone="error" role="alert">{errorMessage}</AmNotice> : null}
      {inquiriesErrorMessage ? <AmNotice tone="error" role="alert">문의 목록을 불러오지 못했습니다: {inquiriesErrorMessage}</AmNotice> : null}

      <div className="am-row-between">
        <AmSegTabs label="답변 상태" items={STATUS_FILTERS.map(filter => ({
          label: filter.label,
          href: createHref(paginationBasePath, { inquiryQuery: inquiryQuery || null, inquiryStatus: filter.value === "all" ? null : filter.value }),
          active: inquiryStatus === filter.value,
        }))} />
        <form method="get" action={filterPathname} role="search" className="am-search" data-align="end">
          {filterBaseParams.map(([key, value]) => (
            <input key={key} type="hidden" name={key} value={value} />
          ))}
          {inquiryStatus !== "all" ? <input type="hidden" name="inquiryStatus" value={inquiryStatus} /> : null}
          <Search aria-hidden="true" />
          <input type="search" name="inquiryQuery" defaultValue={inquiryQuery} maxLength={60} placeholder="문의 제목 검색" aria-label="문의 제목 검색" enterKeyHint="search" />
        </form>
      </div>

      <section className="am-card" data-flush="" aria-labelledby="inquiry-list-title">
        <div className="am-row-between am-card-bar">
          <AmSectionTitle id="inquiry-list-title">내 문의<span className="am-count">{inquiryTotalCount.toLocaleString("ko-KR")}</span></AmSectionTitle>
        </div>

        {inquiries.length > 0 ? (
          <>
            <div className="am-inq-head" aria-hidden="true">
              <span>유형</span><span>제목</span><span className="am-inq-state">상태</span><span>작성일</span><span />
            </div>
            {inquiries.map((inquiry) => {
              const createdLabel = formatDate(inquiry.created_at);
              return (
                <details key={inquiry.id} className="am-inq">
                  <summary className="am-inq-row">
                    <span className="am-inq-type">{getInquiryCategoryLabel(inquiry.category)}</span>
                    <b className="am-inq-title">{inquiry.title}</b>
                    <span className="am-inq-state"><AmPill tone={STATUS_TONES[inquiry.status]}>{STATUS_LABELS[inquiry.status]}</AmPill></span>
                    <span className="am-inq-date">{createdLabel}</span>
                    <ChevronDown className="am-inq-chevron" aria-hidden="true" />
                  </summary>

                  <div className="am-inq-body">
                    <div className="am-inq-msg">
                      <div className="am-inq-msg-head"><b>내 문의</b><span>{createdLabel}</span></div>
                      <p>{inquiry.message}</p>
                      <InquiryAttachmentList attachments={inquiry.attachments} />
                    </div>

                    {inquiry.admin_reply ? (
                      <div className="am-inq-msg" data-answer="">
                        <div className="am-inq-msg-head">
                          <b><span className="am-inq-mark" aria-hidden="true">A</span>아티메뉴 답변</b>
                          <span>{formatDate(inquiry.replied_at)}</span>
                        </div>
                        <p>{inquiry.admin_reply}</p>
                      </div>
                    ) : (
                      <p className="am-inq-wait">아직 답변 전이에요.</p>
                    )}

                    <div className="am-inq-foot">
                      <span className="am-inq-meta">마지막 수정 {formatDate(inquiry.updated_at)}</span>
                      <div className="am-row-actions">
                        <InquiryEditDialog returnTo={returnToPath} inquiry={{
                          id: inquiry.id,
                          title: inquiry.title,
                          message: inquiry.message,
                          category: inquiry.category,
                          attachments: inquiry.attachments,
                          createdLabel,
                        }} />
                        <AmConfirmAction
                          label="삭제"
                          tone="danger"
                          title="문의를 삭제할까요?"
                          subject={inquiry.title}
                          confirmLabel="문의 삭제"
                          action={deleteInquiryAction}
                          fields={{ returnTo: returnToPath, inquiryId: inquiry.id }}
                        >
                          <AmPoints>
                            <li>문의 내용과 받은 답변{inquiry.attachments?.length ? ", 첨부 사진" : ""}이 함께 지워져요.</li>
                            <li>삭제한 문의는 <strong>되돌릴 수 없어요.</strong></li>
                          </AmPoints>
                        </AmConfirmAction>
                      </div>
                    </div>
                  </div>
                </details>
              );
            })}

            {inquiryTotalPages > 1 ? (
              <nav className="am-pager" aria-label="문의 페이지">
                {activeInquiryPage > 1 ? (
                  <Link href={createHref(paginationBasePath, { ...listHrefParams, inquiryPage: activeInquiryPage - 1 })} className={amButtonClass({ size: "icon" })} aria-label="이전 페이지"><ChevronLeft aria-hidden="true" /></Link>
                ) : (
                  <button type="button" disabled className={amButtonClass({ size: "icon" })} aria-label="이전 페이지"><ChevronLeft aria-hidden="true" /></button>
                )}
                <span className="am-num">{activeInquiryPage} / {inquiryTotalPages}</span>
                {activeInquiryPage < inquiryTotalPages ? (
                  <Link href={createHref(paginationBasePath, { ...listHrefParams, inquiryPage: activeInquiryPage + 1 })} className={amButtonClass({ size: "icon" })} aria-label="다음 페이지"><ChevronRight aria-hidden="true" /></Link>
                ) : (
                  <button type="button" disabled className={amButtonClass({ size: "icon" })} aria-label="다음 페이지"><ChevronRight aria-hidden="true" /></button>
                )}
              </nav>
            ) : null}
          </>
        ) : filtered ? (
          <div className="am-blank">
            {inquiryQuery ? (
              // A search found nothing: offer to clear the search (the status tab stays).
              <>
                <b>검색 결과가 없어요</b>
                <span>검색어를 바꾸거나 지워 보세요.</span>
                <Link href={createHref(paginationBasePath, { inquiryStatus: inquiryStatus === "all" ? null : inquiryStatus })} className={amButtonClass()}>검색어 지우기</Link>
              </>
            ) : (
              // Only a status tab is chosen: nothing to clear, the tabs above already switch it.
              <b>{STATUS_FILTERS.find(filter => filter.value === inquiryStatus)?.label ?? "이 상태"} 문의가 없어요</b>
            )}
          </div>
        ) : (
          <div className="am-blank">
            <MessageSquare className="am-blank-icon" aria-hidden="true" />
            <b>아직 문의 내역이 없어요</b>
            <span>궁금한 점을 남겨 주시면 답변 상태와 내용을 여기서 볼 수 있어요.</span>
            <InquiryCreateDialog returnTo={returnToPath} />
          </div>
        )}
      </section>
    </AmScope>
  );
}
