import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "@/app/components/ui/site-arrow";
import { AmOpsDashCard, AmOpsDashKpi } from "@/components/renewal/AmOpsDash";
import InfoTooltip from "@/components/ui/InfoTooltip";
import OperationFeatureToggle from "./OperationFeatureToggle";
import { AmOpsBrandMark } from "@/components/renewal/AmOpsShell";
import { isStoreOperationsTemplate } from "@/lib/operations-dashboard";
import { operationOverviewReception, summarizeOperationOverviews, type OperationSiteOverview } from "@/lib/operation-overview";

const siteName = (overview: OperationSiteOverview) => overview.site.name || "이름 없는 메뉴판";

/** One menu's 주문 / 호출 받기 cell: the state in words, its reason behind ⓘ, and the switch for people who may change it. */
function Reception({ overview, feature }: { overview: OperationSiteOverview; feature: "orders" | "calls" }) {
  const { site, status } = overview;
  const label = feature === "orders" ? "주문" : "호출";
  const state = operationOverviewReception(status, feature);
  const flag = feature === "orders" ? status.settings?.orderEnabled : status.settings?.callEnabled;
  return <div className="am-ops-allrow-rx" data-on={state.accepting ? "true" : undefined}>
    <span className="am-ops-allrow-rxlabel">{label}</span>
    <span>{state.accepting ? "받는 중" : state.value.replace(`${label} `, "")}</span>
    <InfoTooltip label={`${siteName(overview)} ${label} 상태 안내`}>{state.detail}</InfoTooltip>
    {status.canConfigure && typeof flag === "boolean" ? <OperationFeatureToggle menuId={site.menuSiteId} menuName={siteName(overview)} feature={feature} enabled={flag}
      published={status.published} canEnable={status.runtime[feature]} activeTablesReady={status.activeTablesReady} receivingReady={status.receivingReady?.[feature]}
      blockedReason={state.next !== "manage" ? state.detail : null} showReasonHelp={false}/> : null}
  </div>;
}

function Count({ value }: { value: number | null | undefined }) {
  if (typeof value !== "number") return <span className="am-ops-allrow-n" data-off="true">–</span>;
  return <span className="am-ops-allrow-n" data-hot={value > 0 ? "true" : undefined} data-off={value ? undefined : "true"}>{value.toLocaleString("ko-KR")}</span>;
}

export type AllMenuSiteCounts = Record<string, { orders?: number | null; calls?: number | null }>;

/** 전체 메뉴판 dashboard (OpsSubC7 17): four numbers, then one row per menu with its counts and reception switches. */
export default function AllMenuStatusOverview({ overviews, activity = {}, counts = {}, side }: {
  /** Right column beside the menu list (최근 주문 · 최근 호출). */
  side?: ReactNode;
  overviews: OperationSiteOverview[];
  activity?: { orders?: number | null; calls?: number | null };
  counts?: AllMenuSiteCounts;
}) {
  const summary = summarizeOperationOverviews(overviews);
  const none = "운영할 수 있는 베이직·다이닝 메뉴판이 없어요";
  const activityValue = (feature: "orders" | "calls") => typeof activity[feature] === "number" ? activity[feature]!.toLocaleString("ko-KR") : "—";
  const canManage = (feature: "orders" | "calls") => overviews.some(item => item.status.historyAccess[feature]);
  const registered = summary.tables + summary.kiosks;
  return <>
    <section className="am-ops-dk-row" aria-label="전체 메뉴판 숫자">
      <AmOpsDashKpi label="처리할 주문" dot={activity.orders ? "var(--ds-accent)" : undefined} off={typeof activity.orders !== "number"} hot={!!activity.orders}
        value={activityValue("orders")} unit={typeof activity.orders === "number" ? "건" : undefined}
        sub={!summary.total ? none : activity.orders === null ? "주문 정보를 불러오지 못했어요" : typeof activity.orders === "number" ? `주문 받는 메뉴판 ${summary.orders}개${summary.unknownOrders ? ` · 확인 필요 ${summary.unknownOrders}개` : ""}` : "주문을 켜면 보여요"}
        href={canManage("orders") ? "/mypage/operations/orders" : null}/>
      <AmOpsDashKpi label="기다리는 호출" dot={activity.calls ? "var(--ds-accent)" : undefined} off={typeof activity.calls !== "number"}
        value={activityValue("calls")} unit={typeof activity.calls === "number" ? "건" : undefined}
        sub={!summary.total ? none : activity.calls === null ? "호출 정보를 불러오지 못했어요" : typeof activity.calls === "number" ? `호출 받는 메뉴판 ${summary.calls}개${summary.unknownCalls ? ` · 확인 필요 ${summary.unknownCalls}개` : ""}` : "호출을 켜면 보여요"}
        href={canManage("calls") ? "/mypage/operations/calls" : null}/>
      <AmOpsDashKpi label="공개한 메뉴판" off={!summary.total} value={summary.total ? summary.published.toLocaleString("ko-KR") : "—"} unit={summary.total ? "개" : undefined}
        sub={summary.total ? `비공개 ${summary.total - summary.published} · 전체 ${summary.total}` : none}/>
      <AmOpsDashKpi label="등록한 테이블 · 키오스크" off={!summary.knownTableSources}
        value={summary.knownTableSources ? registered.toLocaleString("ko-KR") : "—"} unit={summary.knownTableSources ? "개" : undefined}
        sub={!summary.total ? none : summary.knownTableSources ? `테이블 ${summary.tables} · 키오스크 ${summary.kiosks}${summary.tableSources > summary.knownTableSources ? ` · 못 불러온 메뉴판 ${summary.tableSources - summary.knownTableSources}개` : ""}` : summary.tableSources ? "등록 정보를 불러오지 못했어요" : "테이블·키오스크 관리 권한이 필요해요"}/>
    </section>
    <div className="am-ops-dash-main am-ops-all-main">
    <AmOpsDashCard title="메뉴판별 상태" count={overviews.length} className="am-ops-allmenus">
      {overviews.length ? <>
        <div className="am-ops-allrow" data-head="true" aria-hidden="true"><span/><span>메뉴판</span><span>처리할 주문</span><span>기다리는 호출</span><span>주문 받기</span><span>호출 받기</span><span/></div>
        <ul className="am-ops-allrows">{overviews.map(overview => {
          const name = siteName(overview), count = counts[overview.site.menuSiteId] ?? {};
          const points = overview.status.tableCounts && overview.status.kioskCounts
            ? `테이블 ${overview.status.tableCounts.registered}${overview.status.kioskCounts.registered ? ` · 키오스크 ${overview.status.kioskCounts.registered}` : ""}` : null;
          return <li key={overview.site.menuSiteId} className="am-ops-allrow">
            <AmOpsBrandMark name={name} colorKey={overview.site.menuSiteId}/>
            <div className="am-ops-allrow-name"><b title={name}>{name}</b>
              <small><i data-on={overview.status.published ? "true" : undefined}/>{overview.status.published ? "공개 중" : "비공개"}{points ? ` · ${points}` : ""}</small></div>
            <div className="am-ops-allrow-count"><span className="am-ops-allrow-rxlabel">처리할 주문</span><Count value={count.orders}/></div>
            <div className="am-ops-allrow-count"><span className="am-ops-allrow-rxlabel">기다리는 호출</span><Count value={count.calls}/></div>
            {isStoreOperationsTemplate(overview.site.templateKey) ? <>
              <Reception overview={overview} feature="orders"/>
              <Reception overview={overview} feature="calls"/>
            </> : <p className="am-ops-allrow-only">픽업 번호만 받아요</p>}
            <Link href={`/mypage/operations?site=${encodeURIComponent(overview.site.menuSiteId)}`} className="am-btn am-btn-sm" aria-label={`${name} 운영으로 가기`}>이 메뉴판 운영<ArrowRight aria-hidden="true"/></Link>
          </li>;
        })}</ul>
        <p className="am-ops-allnote">주문 · 호출 받기는 메뉴판마다 따로 켜고 꺼요. 테이블 · QR · 공개 · 설정은 ‘이 메뉴판 운영’으로 들어가서 바꿔요.</p>
      </> : <p className="am-ops-rows-empty" role="status">{none}</p>}
    </AmOpsDashCard>
    {side ? <div className="am-ops-dash-side">{side}</div> : null}
    </div>
  </>;
}
