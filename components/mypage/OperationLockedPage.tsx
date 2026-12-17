import { redirect } from "next/navigation";
import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import { LkPage, LkTierPage, type LkFact } from "@/components/renewal/AmLk";
import { isReceptionOn, loadReception } from "./OperationReceptionStatus";
import { getDiningTemplateTier } from "@/lib/dining-product-tiers";
import { SERVICE_TIER_HIGHLIGHTS, SERVICE_TIER_LABELS, getServiceTierLock, getServiceTierMonthlyPrice, getTierChangeHref } from "@/lib/service-tiers";
import { MenuSiteAccessError, type MenuSitePermission } from "@/lib/menu-site-permissions";
import { getStoreOperationsContext } from "@/lib/server/store-operations-context";
import { isStoreOperationsTemplate } from "@/lib/operations-dashboard";

/** 은/는: a Hangul syllable with a final consonant (주방, 매출, 픽업 요청) takes 은. */
function hasFinalConsonant(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code < 11172 && code % 28 !== 0;
}

export type LockedFeature = "orders" | "calls" | "kitchen" | "pickup" | "sales";

const FEATURES: Record<LockedFeature, { label: string; permission: MenuSitePermission; notice: string }> = {
  orders: { label: "카운터", permission: "order.read", notice: "orders" },
  calls: { label: "호출 처리", permission: "call.manage", notice: "calls" },
  kitchen: { label: "주방", permission: "order.read", notice: "orders" },
  pickup: { label: "픽업 요청", permission: "pickup.manage", notice: "pickup" },
  sales: { label: "매출", permission: "sales.read", notice: "sales" },
};

const TIER_LOCK_SUBJECTS: Record<LockedFeature, string> = {
  orders: "주문은", calls: "호출 처리는", kitchen: "주방은", pickup: "픽업 요청은", sales: "매출은",
};

/**
 * Store-operations lock screen (renewal B frame 04; user chose "잠금 화면 보여 주기", 2026-12-06): a feature that is not
 * available for this menu shows why and what to do instead of silently returning to the dashboard. A staff role
 * without the feature's permission still returns to the dashboard with the permission notice, as before.
 */
export default async function OperationLockedPage({ menuId, feature }: { menuId: string; feature: LockedFeature }) {
  const context = await getStoreOperationsContext(menuId).catch((error: unknown) => {
    if (error instanceof MenuSiteAccessError && error.code === "AUTH_REQUIRED") redirect(`/sign-in?next=${encodeURIComponent(`/mypage/menus/${menuId}/${feature}`)}`);
    throw error;
  });
  const site = context.sites.find(item => item.menuSiteId === menuId);
  if (!site) redirect("/mypage/operations");
  const { label, permission, notice } = FEATURES[feature];
  const dashboard = `/mypage/operations?site=${encodeURIComponent(menuId)}`;
  if (!site.permissions.includes(permission)) redirect(`${dashboard}&message=permission-denied&feature=${notice}`);

  const tierLock = getServiceTierLock(site.serviceTier, feature);
  if (tierLock && site.serviceTier) {
    const current = site.serviceTier;
    const service = getDiningTemplateTier(site.templateKey) === "multi" ? "dining" as const : "basic" as const;
    const currentPrice = getServiceTierMonthlyPrice(service, current);
    const verb = feature === "sales" ? "볼" : "쓸";
    const subject = TIER_LOCK_SUBJECTS[feature];
    const options = site.isOwner ? tierLock.options.map(tier => ({
      mark: SERVICE_TIER_LABELS[tier].mark,
      name: SERVICE_TIER_LABELS[tier].name,
      monthlyIncrease: `+${(getServiceTierMonthlyPrice(service, tier) - currentPrice).toLocaleString("ko-KR")}원`,
      highlights: SERVICE_TIER_HIGHLIGHTS[tier],
      href: getTierChangeHref(menuId, tier),
      recommended: tier === "operations",
    })) : [];
    return <StoreOperationsShell sites={context.sites} selectedSite={site} activeSection={feature} look="editorial">
      <LkTierPage
        title={`${subject} ${SERVICE_TIER_LABELS[tierLock.required].short}부터 ${verb} 수 있어요`}
        options={options}
        footnote={site.isOwner ? "버튼을 누르면 ‘이용 범위 바꾸기’ 창이 열려요. 금액을 확인한 뒤 결제해요." : undefined}
      >
        {site.isOwner
          ? `지금은 ${SERVICE_TIER_LABELS[current].short}을 쓰고 있어요. 올리면 바로 열리고, 이번 달은 남은 날만큼만 결제돼요.`
          : `${subject} 아직 이 매장에서 쓰지 않아요. 사장님이 이용 범위를 올리면 ${verb} 수 있어요.`}
      </LkTierPage>
    </StoreOperationsShell>;
  }

  const orderBased = feature === "orders" || feature === "kitchen" || feature === "sales";
  const settingsHref = `/mypage/menus/${menuId}/${feature === "calls" ? "calls" : "orders"}/settings`;
  const switchName = feature === "calls" ? "호출" : "주문";
  let reason: string;
  const facts: LkFact[] = [];
  let reception: Awaited<ReturnType<typeof loadReception>> | undefined;
  const actions: Array<{ href: string; label: string; primary?: boolean }> = [];
  if (feature === "pickup") {
    reason = "픽업 요청은 픽업 요청 기능이 있는 메뉴판에서 쓸 수 있어요.";
    if (site.canConfigure) actions.push({ href: "/pricing", label: "이용권 보기", primary: true });
  } else if (!isStoreOperationsTemplate(site.templateKey)) {
    // A Display menu never takes orders or calls, whatever its plan: point to the one thing it does run.
    reason = "디스플레이 메뉴판은 픽업 요청만 써요.";
    if (site.operationAccess.pickup) actions.push({ href: `/mypage/menus/${menuId}/pickup`, label: "픽업 요청으로", primary: true });
  } else if (!site.tableSetupAvailable) {
    reason = `${orderBased ? "주문" : "호출"} 기능이 있는 이용권에서 ${feature === "sales" ? "볼" : "쓸"} 수 있어요.`;
    if (site.canConfigure) actions.push({ href: "/pricing", label: "이용권 보기", primary: true });
  } else if (site.canConfigure) {
    reason = `메뉴판을 공개하고 테이블·키오스크를 등록한 뒤 ${switchName}을 켜면 ${feature === "sales" ? "볼" : "쓸"} 수 있어요.`;
    actions.push({ href: settingsHref, label: `${switchName} 설정`, primary: true });
    // 지금 상태 (2026-12-17, canvas RestE 01 ①): what is already done and what is still missing, for owners and managers.
    const kind = feature === "calls" ? "calls" as const : "orders" as const;
    reception = await loadReception(site);
    facts.push({ label: site.status === "published" ? "메뉴판 공개" : "메뉴판 비공개", done: site.status === "published" });
    if (site.activeTablesReady !== null) facts.push({ label: site.activeTablesReady ? "테이블 · 키오스크 있음" : "테이블 · 키오스크 없음", done: site.activeTablesReady });
    if (site.activeTablesReady && site.receivingReady[kind] !== null) facts.push({ label: site.receivingReady[kind] ? `${switchName} 받는 테이블 있음` : `${switchName} 받는 테이블 없음`, done: Boolean(site.receivingReady[kind]) });
    const on = isReceptionOn(site, kind, reception.settingsData, reception.summary);
    facts.push({ label: `${switchName} 받기 ${on ? "켜짐" : "꺼짐"}`, done: on });
  } else {
    reason = `사장님이 ${switchName}을 켜면 ${feature === "sales" ? "볼" : "쓸"} 수 있어요.`;
  }
  actions.push({ href: dashboard, label: "요약으로" });

  return <StoreOperationsShell sites={context.sites} selectedSite={site} activeSection={feature} look="editorial" reception={reception}>
    <LkPage title={`${label}${hasFinalConsonant(label) ? "은" : "는"} 아직 ${feature === "sales" ? "볼" : "쓸"} 수 없어요`} actions={actions} facts={facts}>{reason}</LkPage>
  </StoreOperationsShell>;
}
