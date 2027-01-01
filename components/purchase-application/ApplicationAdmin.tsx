import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/app/components/ui/table";
import { AmNotice, amButtonClass } from "@/components/renewal";
import "@/components/renewal/purchase-application.css";
import { AmPill, AmSectionTitle, AmSegTabs } from "@/components/renewal/account";
import { APPLICANT_RELATION_LABELS, BUSINESS_DOCUMENT_LABELS, isApplicantRelation } from "@/lib/purchase-application";
import { formatApplicationDate } from "@/lib/purchase-application-view";
import type { loadPurchaseApplicationDetail, loadPurchaseApplicationQueue } from "@/lib/server/purchase-application-service";
import { APPLICATION_TONES } from "./ApplicationCard";
import ApplicationReview from "./ApplicationReview";

const PATH = "/admin/purchase-applications";
const TABS = { reviewing: "확인 기다림", approved: "승인", rejected: "반려" } as const;
export type ApplicationTab = keyof typeof TABS;
export const isApplicationTab = (value: unknown): value is ApplicationTab => typeof value === "string" && Object.hasOwn(TABS, value);
const businessNumber = (value: string) => value.replace(/^(\d{3})(\d{2})(\d{5})$/, "$1-$2-$3");
const applicant = (row: { applicant_relation: string; applicant_name: string | null }) =>
  [row.applicant_name, isApplicantRelation(row.applicant_relation) ? APPLICANT_RELATION_LABELS[row.applicant_relation] : null].filter(Boolean).join(" · ");

export function ApplicationQueue({ tab, page, rows, counts }: { tab: ApplicationTab; page: number } & Awaited<ReturnType<typeof loadPurchaseApplicationQueue>>) {
  return (
    <>
      <AmSegTabs label="신청 상태" items={(Object.keys(TABS) as ApplicationTab[]).map(key => ({ label: `${TABS[key]} ${counts[key].toLocaleString("ko-KR")}`, href: `${PATH}?status=${key}`, active: key === tab }))} />
      {rows.length === 0 ? <AmNotice>{tab === "reviewing" ? "확인을 기다리는 신청이 없어요." : "신청이 없어요."}</AmNotice> : (
        <Table variant="management" label="서류 확인 목록">
          <TableHeader><TableRow><TableHead>받은 시각</TableHead><TableHead>상호</TableHead><TableHead>대표자</TableHead><TableHead>신청한 사람</TableHead><TableHead>상태</TableHead><TableHead>확인</TableHead></TableRow></TableHeader>
          <TableBody>{rows.map(row => (
            <TableRow key={row.id}>
              <TableCell nowrap>{formatApplicationDate(row.submitted_at, true)}</TableCell>
              <TableCell nowrap><b>{row.businessName}</b></TableCell>
              <TableCell nowrap>{row.representative_name}</TableCell>
              <TableCell nowrap>{applicant(row)}</TableCell>
              <TableCell nowrap><AmPill tone={APPLICATION_TONES[tab]}>{TABS[tab]}</AmPill></TableCell>
              <TableCell><Link className={amButtonClass({ variant: tab === "reviewing" ? "primary" : "outline", size: "sm" })} href={`${PATH}?application=${row.id}`}>{tab === "reviewing" ? "확인하기" : "보기"}</Link></TableCell>
            </TableRow>
          ))}</TableBody>
        </Table>
      )}
      {counts[tab] > 50 ? (
        <nav className="site-action-row" aria-label="신청 목록 페이지">
          {page > 1 ? <Link className="am-btn" href={`${PATH}?status=${tab}&page=${page - 1}`}>이전</Link> : null}
          <span>{page} / {Math.ceil(counts[tab] / 50)}</span>
          {page * 50 < counts[tab] ? <Link className="am-btn" href={`${PATH}?status=${tab}&page=${page + 1}`}>다음</Link> : null}
        </nav>
      ) : null}
    </>
  );
}

export function ApplicationDetail({ application, documents }: Awaited<ReturnType<typeof loadPurchaseApplicationDetail>>) {
  const profile = application.business_profiles;
  const facts: [string, ReactNode][] = [
    ["사업자등록번호", businessNumber(application.business_registration_number)],
    ["상호", profile?.business_name ?? "-"],
    ["대표자", application.representative_name],
    ["개업일자", profile?.opening_date?.replaceAll("-", ".") ?? "-"],
    ["국세청 확인", profile?.business_status ?? "-"],
    ["신청한 사람", applicant(application)],
    ...(application.applicant_birth_date ? [["신청한 사람 생년월일", application.applicant_birth_date.replaceAll("-", ".")] as [string, string]] : []),
    ["받은 시각", formatApplicationDate(application.submitted_at, true)],
  ];
  return (
    <>
      <Link href={PATH} className="am-btn am-btn-link">서류 확인 목록으로</Link>
      <div className="am-pa-split">
        <section>
          <AmSectionTitle>신청 내용</AmSectionTitle>
          <dl className="am-pa-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          {application.status === "reviewing"
            ? <ApplicationReview id={application.id} self={application.applicant_relation === "self"} />
            : <div className="am-pa-checks"><AmNotice>{isApplicationTab(application.status) ? `${TABS[application.status]}한 신청이에요.` : "끝난 신청이에요."}{application.reject_reason ? ` 이유: ${application.reject_reason}` : ""}</AmNotice></div>}
        </section>
        <section>
          <AmSectionTitle>받은 서류</AmSectionTitle>
          {documents.length === 0 ? <AmNotice>서류를 지웠어요.</AmNotice> : (
            <div className="am-pa-papers">
              {documents.map(({ kind, type, url }) => (
                <div key={kind} className="am-pa-paper">
                  <div>{BUSINESS_DOCUMENT_LABELS[kind]}{url ? <a className={amButtonClass({ size: "sm" })} href={url} target="_blank" rel="noopener noreferrer" aria-label={`${BUSINESS_DOCUMENT_LABELS[kind]} 새 창에서 크게 보기`}>크게 보기</a> : null}</div>
                  <div className="am-pa-sheet">
                    {!url ? "파일을 열 수 없어요." : type === "application/pdf" ? "PDF 파일이에요. 크게 보기로 열어 주세요." : <Image src={url} alt={BUSINESS_DOCUMENT_LABELS[kind]} width={600} height={800} unoptimized />}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
