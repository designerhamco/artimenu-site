import Link from "next/link";
import type { ReactNode } from "react";
import { Globe, LayoutGrid, ShoppingBag, Bell } from "@/app/components/ui/site-icon";
import { ArrowRight } from "@/app/components/ui/site-arrow";
import { OverviewCard, OverviewCardResponsiveLabel, OverviewCardGroup } from "@/app/components/ui/overview-card";
import { Button } from "@/app/components/ui/button";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { getOperationReceptionState } from "@/lib/operation-reception-state";
import OperationFeatureToggle from "./OperationFeatureToggle";

export type OperationStatusCardsProps = {
  menuId: string;
  published: boolean;
  canPublish: boolean;
  canConfigure: boolean;
  permissions: { orders: boolean; calls: boolean; tables: boolean; edit: boolean };
  historyAccess: { orders: boolean; calls: boolean };
  settings: { orderEnabled: boolean | null; callEnabled: boolean | null } | null;
  runtime: { orders: boolean; calls: boolean; tables: boolean };
  activeTablesReady: boolean | null;
  tableCounts: { registered: number; active: number; disabled: number } | null;
  kioskCounts?: { registered: number; active: number } | null;
  /** "renewal": store operations renewal B cells (components/renewal/ops.css); same values, links and switches. */
  appearance?: "default" | "renewal";
};

type StatusLink = { href: string; label: string; compact?: string; ariaLabel?: string };
type StatusCell = { key: string; label: string; icon: ReactNode; value: string; compactValue?: string; detail?: ReactNode; help?: ReactNode; control?: ReactNode; link: StatusLink | null; note?: string };

export default function OperationStatusCards(props: OperationStatusCardsProps) {
  const { menuId, published, canPublish, canConfigure, permissions, historyAccess, settings, runtime, activeTablesReady, tableCounts } = props;
  const editHref = `/mypage/menus/${menuId}/edit`;
  const tablesHref = `/mypage/menus/${menuId}/tables`;
  const registered = tableCounts && props.kioskCounts ? tableCounts.registered + props.kioskCounts.registered : null;

  const cells: StatusCell[] = [
    { key: "publish", label: "메뉴판 공개 상태", icon: <Globe />, value: published ? "공개 중" : "비공개",
      detail: published ? "손님이 메뉴판을 볼 수 있습니다." : "메뉴판을 공개하면 주문·호출을 켤 수 있습니다.",
      link: permissions.edit || canPublish ? { href: `${editHref}?tab=publish`, label: "메뉴판 공개 설정", compact: "공개 설정", ariaLabel: "메뉴판 공개 설정" } : null,
      note: "공개 설정은 사장님에게 요청해 주세요." },
    { key: "tables", label: "테이블·키오스크 등록", icon: <LayoutGrid />,
      value: registered !== null ? registered === 0 ? "미등록" : `등록 ${registered.toLocaleString("ko-KR")}개` : permissions.tables ? "상태 확인 불가" : "확인 불가",
      detail: tableCounts && props.kioskCounts ? <><span className="block">테이블 {tableCounts.registered.toLocaleString("ko-KR")}개</span><span className="block">키오스크 {props.kioskCounts.registered.toLocaleString("ko-KR")}개</span></> : permissions.tables ? "등록 정보를 불러오지 못했습니다." : "테이블·키오스크 관리 권한이 필요합니다.",
      help: "주문·호출 기능을 사용할 때만 등록해 주세요. 메뉴판만 보여주는 경우에는 등록하지 않아도 됩니다. 같은 지도에서 두 유형을 함께 배치할 수 있습니다.",
      link: permissions.tables ? { href: tablesHref, label: "테이블·키오스크 관리", compact: "등록 관리", ariaLabel: "테이블·키오스크 관리" } : null,
      note: "등록 설정은 사장님에게 요청해 주세요." },
    ...(["orders", "calls"] as const).map((feature): StatusCell => {
      const label = feature === "orders" ? "주문" : "호출";
      const flag = feature === "orders" ? settings?.orderEnabled : settings?.callEnabled;
      const state = getOperationReceptionState({ feature, published, enabled: flag === true,
        settingsKnown: typeof flag === "boolean", runtimeEnabled: runtime[feature], activeTablesReady,
        registeredTables: registered ?? (tableCounts ? tableCounts.registered : null), canRead: permissions[feature] });
      const target = state.next === "publish" && canPublish ? { href: `${editHref}?tab=publish`, label: "메뉴판 공개" }
        : state.next === "tables" && permissions.tables ? { href: tablesHref, label: "테이블·키오스크 관리" }
          : historyAccess[feature] ? { href: `/mypage/menus/${menuId}/${feature}`, label: `${label} 관리` }
            : canConfigure ? { href: `/mypage/menus/${menuId}/${feature}/settings`, label: `${label} 설정` } : null;
      return { key: feature, label: `전체 ${label} 상태`, icon: feature === "orders" ? <ShoppingBag /> : <Bell />,
        value: state.value, compactValue: state.value.startsWith(`${label} `) ? state.value.slice(label.length + 1) : state.value, help: state.detail,
        control: canConfigure && typeof flag === "boolean" ? <OperationFeatureToggle menuId={menuId} feature={feature} enabled={flag}
          published={published} canEnable={runtime[feature]} activeTablesReady={activeTablesReady}
          blockedReason={state.next !== "manage" ? state.detail : null} showReasonHelp={false} /> : undefined,
        link: canConfigure ? { href: `/mypage/menus/${menuId}/${feature}/settings`, label: `${label} 설정` } : target };
    }),
  ];

  if (props.appearance === "renewal") {
    return <div className="am-ops-status" role="group" aria-label="매장 운영 요약">
      {cells.map(cell => <div key={cell.key} className="am-ops-status-cell">
        <div className="am-ops-status-top"><span>{cell.label}</span>{cell.help ? <InfoTooltip label={`${cell.label} 안내`} compactOnMobile>{cell.help}</InfoTooltip> : null}
          {cell.control ? <span className="am-ops-status-control">{cell.control}</span> : null}</div>
        <p className="am-ops-status-value">{cell.value}</p>
        {cell.detail ? <p className="am-ops-status-detail">{cell.detail}</p> : null}
        {cell.link ? <div className="am-ops-status-action"><Link href={cell.link.href} aria-label={cell.link.ariaLabel} className="am-ops-more">{cell.link.label}<ArrowRight aria-hidden="true" /></Link></div>
          : cell.note ? <p className="am-ops-status-detail">{cell.note}</p> : null}
      </div>)}
    </div>;
  }

  return <OverviewCardGroup label="매장 운영 요약">
    {cells.map(cell => <OverviewCard key={cell.key} label={cell.label} icon={cell.icon}
      value={cell.compactValue ? <OverviewCardResponsiveLabel compact={cell.compactValue}>{cell.value}</OverviewCardResponsiveLabel> : cell.value}
      detail={cell.detail} help={cell.help} control={cell.control}
      footer={cell.link ? <Button variant="outline" asChild><Link href={cell.link.href} aria-label={cell.link.ariaLabel}>{cell.link.compact ? <OverviewCardResponsiveLabel compact={cell.link.compact}>{cell.link.label}</OverviewCardResponsiveLabel> : cell.link.label}<ArrowRight aria-hidden="true" /></Link></Button>
        : cell.note ? <p className="type-footnote site-copy-muted">{cell.note}</p> : null} />)}
  </OverviewCardGroup>;
}
