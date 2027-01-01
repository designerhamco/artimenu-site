import "@/components/renewal/renewal.css";
import "@/components/renewal/purchase-application.css";

import type { ReactNode } from "react";

import { Badge } from "@/app/components/ui/badge";
import MenuSummaryCard from "@/components/mypage/MenuSummaryCard";
import { AmPill } from "@/components/renewal/account";
import { APPLICATION_STATUS_LABELS } from "@/lib/purchase-application";
import type { PurchaseApplicationView } from "@/lib/purchase-application-view";
import ApplicationActions from "./ApplicationActions";
import type { PurchasePayment } from "./PayDialog";

export const APPLICATION_TONES = { reviewing: "warning", rejected: "danger", approved: "success" } as const;

function monthDay(value: string | null) {
  return value ? new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" }).format(new Date(value)) : "30일 뒤";
}

/** 내 메뉴판의 신청 카드. 아직 메뉴판이 아니어서 이용 중 개수에는 넣지 않는다. */
export default function ApplicationCard({ application, payment, thumbnail }: { application: PurchaseApplicationView; payment?: PurchasePayment; thumbnail: ReactNode }) {
  const status = application.status as keyof typeof APPLICATION_TONES;
  const note = status === "rejected" ? application.rejectReason : status === "approved" ? `${monthDay(application.approvedUntil)}까지 결제해 주세요.` : "영업일 1일 안에 알려 드려요.";
  return (
    <MenuSummaryCard cardKey={`application-${application.id}`} lifecycle="active" name={application.menuName}
      meta={`${application.serviceLabel} · ${application.templateName}`} thumbnail={thumbnail}
      chips={<><Badge>신청 중</Badge><span className="am am-pa-state"><AmPill tone={APPLICATION_TONES[status]}>{APPLICATION_STATUS_LABELS[status]}</AmPill></span></>}
      status={note ? <span className="am-pa-note" title={note}>{note}</span> : undefined}
      primaryAction={<ApplicationActions application={application} payment={payment} place="card" />} />
  );
}
