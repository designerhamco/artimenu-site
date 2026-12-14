import { AmOpsState } from "@/components/renewal/AmOps";
import OperationFeatureToggle from "@/components/mypage/OperationFeatureToggle";
import { clearReceptionWithoutReceivingPoints, retireStoreTerminalOrderSwitch, loadMenuOrderSettings, loadOperationReceptionSummary } from "@/lib/server/menu-order-settings-service";
import type { StoreOperationsSite } from "@/lib/server/store-operations-context";

type Settings = Awaited<ReturnType<typeof loadMenuOrderSettings>>;
type Summary = Awaited<ReturnType<typeof loadOperationReceptionSummary>>;

async function optional<T>(enabled: boolean, loader: () => Promise<T>): Promise<T | null> {
  if (!enabled) return null;
  try {
    return await loader();
  } catch (error) {
    console.warn("[store-operations-bar] reception load failed", { message: error instanceof Error ? error.message : "unknown" });
    return null;
  }
}

/** Whether customers can order / call right now: published, an active table, the runtime and the saved switch. */
export function isReceptionOn(site: StoreOperationsSite, feature: "orders" | "calls", settingsData: Settings | null, summary: Summary | null) {
  const settings = settingsData?.settings ?? summary;
  const runtime = settingsData?.runtime ?? { orders: summary?.runtime.orders ?? false, calls: summary?.runtime.calls ?? false };
  return site.status === "published" && site.activeTablesReady === true && site.receivingReady?.[feature] === true && runtime[feature]
    && (feature === "orders" ? settings?.orderEnabled : settings?.callEnabled) === true;
}

export async function loadReception(site: StoreOperationsSite) {
  const access = site.operationAccess;
  // Nowhere takes orders / calls: switch a saved 주문/호출 받기 off first, so the bar never shows "on" with nothing to take them.
  if (site.receivingReady?.orders === false || site.receivingReady?.calls === false) {
    const ready = await clearReceptionWithoutReceivingPoints(site.menuSiteId).catch(() => null);
    if (ready) site.receivingReady = ready;
  }
  const [settingsData, summary] = await Promise.all([
    optional(site.canConfigure, () => loadMenuOrderSettings(site.menuSiteId)),
    optional(!site.canConfigure && (access.orders || access.calls), () => loadOperationReceptionSummary(site.menuSiteId)),
  ]);
  if (settingsData?.settings.terminalOrderEnabled === false && await retireStoreTerminalOrderSwitch(site.menuSiteId).catch(() => false))
    settingsData.settings.terminalOrderEnabled = true;
  return { settingsData, summary };
}

/**
 * 주문 받기 · 호출 받기 in the store operations bar (renewal C): the owner/manager switch (same action, gates and
 * reasons as before), or a dot + words for staff. Shown on every store operations page of one menu.
 */
export default async function OperationReceptionStatus({ site, reception }: { site: StoreOperationsSite; reception?: Awaited<ReturnType<typeof loadReception>> }) {
  const { settingsData, summary } = reception ?? await loadReception(site);
  const settings = settingsData?.settings ?? summary;
  const published = site.status === "published";
  return <>{(["orders", "calls"] as const).filter(feature => site.operationAccess[feature] || site.canConfigure).map(feature => {
    const label = feature === "orders" ? "주문" : "호출", on = isReceptionOn(site, feature, settingsData, summary);
    const flag = feature === "orders" ? settings?.orderEnabled : settings?.callEnabled;
    return <AmOpsState key={feature} on={on} control={Boolean(site.canConfigure && settingsData && typeof flag === "boolean")}>
      {site.canConfigure && settingsData && typeof flag === "boolean"
        ? <OperationFeatureToggle key={`${site.menuSiteId}:${feature}`} menuId={site.menuSiteId} feature={feature} enabled={flag} published={published}
          canEnable={settingsData.runtime[feature]} activeTablesReady={site.activeTablesReady} receivingReady={site.receivingReady?.[feature]} toolbarLabel={`${label} 받기`} />
        : site.canConfigure && !settingsData ? <span role="alert">{label} 설정 확인 불가</span> : on ? `${label} 받는 중` : `${label} 꺼짐`}
    </AmOpsState>;
  })}</>;
}
