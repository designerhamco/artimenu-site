import { isDisplayMenuTemplate } from "../display-template-keys";
import "server-only";
import { isPaidTableOperationsEligible } from "@/lib/table-operations-eligibility";
import { getDiningTemplateTier } from "@/lib/dining-product-tiers";
import { isCallRuntimeEnabledForSite } from "@/lib/call-runtime";
import { isTableManagementRuntimeEnabledForSite } from "@/lib/table-management-runtime";
import { isOrderDashboardRuntimeEnabledForSite } from "@/lib/order-dashboard-runtime";
import { isPostpayOrderRuntimeEnabledForSite } from "@/lib/postpay-order-runtime";
import {
  getMenuSiteAccessStateForMenuSite,
  requireMenuSitePermission,
  requireMenuSiteWriteAccess,
} from "./menu-site-access-service";
import { createAdminClient } from "@/lib/supabase/admin";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import {
  readMenuOrderSettings,
  mergeMenuOrderSettingsSection,
  type MenuOrderSettingsSection,
  type MenuOrderSettings,
} from "@/lib/menu-order-settings";
import type { Json } from "@/lib/supabase/types";
import type { MenuStoreType } from "@/lib/store-type";
import { loadReceivingReadiness } from "./order-point-receiving";
import { syncTerminalReception } from "./table-terminal-service";

export async function loadOperationReceptionSummary(menuId: string) {
  const context = await requireMenuSitePermission(menuId, "menu.read");
  const canReadOrders = context.permissions.has("order.read");
  const canReadCalls = context.permissions.has("call.manage");
  if (!canReadOrders && !canReadCalls) throw new Error("운영 현황을 확인할 권한이 없어요.");
  const { data, error } = await createAdminClient().from("menu_sites").select("settings").eq("id", menuId).maybeSingle();
  if (error || !data) throw new Error("사용 설정을 불러오지 못했어요.");
  const settings = readMenuOrderSettings(data.settings);
  return { orderEnabled: canReadOrders ? settings.orderEnabled : null, callEnabled: canReadCalls ? settings.callEnabled : null,
    terminalOrderEnabled: canReadOrders ? settings.terminalOrderEnabled : undefined, customerCheckout: canReadOrders ? settings.customerCheckout : undefined, storeType: settings.storeType,
    runtime: { orders: isPostpayOrderRuntimeEnabledForSite(menuId) && isTableManagementRuntimeEnabledForSite(menuId), calls: isCallRuntimeEnabledForSite(menuId) && isTableManagementRuntimeEnabledForSite(menuId) } };
}
export async function loadMenuOrderSettings(menuId: string) {
  const context = await requireMenuSitePermission(menuId, "menu.read");
  if (!context.isOwner)
    throw new MenuSiteAccessError(
      "MENU_SITE_PERMISSION_DENIED",
      "주문 설정은 사장님만 변경할 수 있어요.",
      403,
    );
  const { data, error } = await createAdminClient()
    .from("menu_sites")
    .select("id,name,status,settings,updated_at,template_key")
    .eq("id", menuId)
    .eq("user_id", context.actorUserId)
    .single();
  if (error || !data) throw new Error("메뉴판 설정을 불러오지 못했어요.");
  const access = await getMenuSiteAccessStateForMenuSite({ menuSiteId: menuId });
  const eligible = isPaidTableOperationsEligible(access, data.template_key);
  const callsAllowed = isPaidTableOperationsEligible(access, data.template_key, "calls");
  const ordersAllowed = isPaidTableOperationsEligible(access, data.template_key, "orders");
  return {
    site: data,
    settings: readMenuOrderSettings(data.settings),
    callService: getDiningTemplateTier(data.template_key) === "multi" ? "dining" as const : "basic" as const,
    runtime: {
      calls: callsAllowed && isCallRuntimeEnabledForSite(menuId) && isTableManagementRuntimeEnabledForSite(menuId),
      orders: ordersAllowed && isPostpayOrderRuntimeEnabledForSite(menuId) && isTableManagementRuntimeEnabledForSite(menuId),
      tables: eligible && isTableManagementRuntimeEnabledForSite(menuId),
      dashboard: ordersAllowed && isOrderDashboardRuntimeEnabledForSite(menuId),
    },
  };
}
export async function saveMenuOrderSettings(
  menuId: string,
  input: MenuOrderSettings,
  section: MenuOrderSettingsSection,
  /** The settings form does not carry 주문 받기 / 호출 받기: keep what is stored now. */
  { keepFeature = false }: { keepFeature?: boolean } = {},
) {
  return writeMenuOrderSettings(menuId, section, (settings) => mergeMenuOrderSettingsSection(settings,
    keepFeature ? { ...input, orderEnabled: settings.orderEnabled, callEnabled: settings.callEnabled } : input, section));
}

export async function setMenuOrderFeatureEnabled(
  menuId: string,
  section: MenuOrderSettingsSection,
  enabled: boolean,
  expectedEnabled: boolean,
) {
  if ((section !== "orders" && section !== "calls") || typeof enabled !== "boolean" || typeof expectedEnabled !== "boolean")
    throw new Error("변경할 사용 설정을 확인해 주세요.");
  return writeMenuOrderSettings(menuId, section, (settings) => {
    const key = section === "orders" ? "orderEnabled" : "callEnabled";
    if (settings[key] !== expectedEnabled)
      throw new Error("다른 화면에서 사용 설정이 변경됐어요. 새로고침된 상태를 확인해 주세요.");
    // Read and change one flag in the same write flow. Do not replay checkout/phone
    // preferences supplied by a stale dashboard over newer detailed settings.
    // Turning it on again clears the "switched off by itself" note for that feature.
    if (!enabled || !settings.receptionAutoOff) return { ...settings, [key]: enabled };
    const autoOff = { ...settings.receptionAutoOff };
    delete autoOff[section];
    return { ...settings, [key]: enabled, receptionAutoOff: autoOff };
  });
}

/** 매장 유형 from the 요약 setup popup (2026-12-18): changes only `storeType`, owner only (same write rules). */
export async function setMenuStoreType(menuId: string, storeType: MenuStoreType) {
  if (storeType !== "table" && storeType !== "counter" && storeType !== "both") throw new Error("매장 유형을 다시 골라 주세요.");
  return writeMenuOrderSettings(menuId, "orders", (settings) => ({ ...settings, storeType }));
}

async function writeMenuOrderSettings(
  menuId: string,
  section: MenuOrderSettingsSection,
  resolveNext: (settings: MenuOrderSettings) => MenuOrderSettings,
) {
  const permission = await requireMenuSitePermission(menuId, "menu.edit");
  if (!permission.isOwner)
    throw new MenuSiteAccessError(
      "MENU_SITE_PERMISSION_DENIED",
      "주문 설정은 사장님만 변경할 수 있어요.",
      403,
    );
  const { context, supabase } = await requireMenuSiteWriteAccess(
    menuId,
    "menu.edit",
    "menu_order_settings",
  );
  const { site, settings, runtime } = await loadMenuOrderSettings(menuId);
  const next = resolveNext(settings);
  if (isDisplayMenuTemplate(site.template_key))
    throw new Error("디스플레이는 주문 기능을 지원하지 않아요.");
  if (section === "orders" && next.orderEnabled && !next.postpayEnabled)
    throw new Error(
      "현재는 후불 주문을 사용해야 해요. 선결제는 준비 중이에요.",
    );
  const enabled = section === "orders" ? next.orderEnabled : next.callEnabled;
  if (site.status !== "published") {
    if (enabled) throw new Error("메뉴판을 공개한 뒤 주문·호출 기능을 켤 수 있어요.");
    next.orderEnabled = false;
    next.callEnabled = false;
  }
  if (enabled) {
    if (!runtime.tables)
      throw new Error("테이블 기능 연결 후 테이블을 등록·활성화해 주세요.");
    if (!runtime[section]) throw new Error("현재 이 기능을 사용할 수 없어요. 잠시 후 다시 시도해 주세요.");
    const { data: table, error: tableError } = await createAdminClient().from("menu_tables")
      .select("id").eq("menu_site_id", menuId).eq("status", "active").neq("point_kind", "counter").limit(1).maybeSingle();
    if (tableError) throw new Error("테이블 상태를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.");
    if (!table) throw new Error("활성 테이블 또는 키오스크를 먼저 준비해 주세요. 테이블·키오스크 관리에서 등록·활성화할 수 있어요.");
    const receiving = await loadReceivingReadiness([menuId]);
    if (!receiving) throw new Error("테이블 상태를 불러오지 못했어요. 새로고침해 주세요.");
    if (!receiving.get(menuId)?.[section])
      throw new Error(`${section === "orders" ? "주문" : "호출"}을 받는 테이블이 없어서 켤 수 없어요. 테이블 배치에서 테이블별 ${section === "orders" ? "주문" : "호출"} 받기를 켜면 켤 수 있어요.`);
  }
  const root =
    site.settings &&
    typeof site.settings === "object" &&
    !Array.isArray(site.settings)
      ? site.settings
      : {};
  let query = supabase
    .from("menu_sites")
    .update({ settings: { ...root, table_order: next } as Json })
    .eq("id", menuId)
    .eq("user_id", context.actorUserId);
  if (enabled) query = query.eq("status", "published");
  query = site.updated_at
    ? query.eq("updated_at", site.updated_at)
    : query.is("updated_at", null);
  const { data, error } = await query.select("id").maybeSingle();
  if (error || !data)
    throw new Error(
      "설정이 변경됐거나 저장하지 못했어요. 새로고침 후 다시 시도해 주세요.",
    );
  return next;
}

/**
 * 받는 곳이 없으면 주문·호출 받기도 꺼짐 (2026-12-14; first for "no table in use", then widened, user: "휴대폰 주문,
 * 태블릿 주문 모두 꺼지면 자동으로 전체주문도 꺼지기로"): when no active table/kiosk takes orders (customer QR switch, or a
 * tablet switch with a tablet connected), a saved 주문 받기 left on is switched off; the same for 호출 받기. Otherwise the
 * bar showed "주문 받는 중" with nowhere to order from, and the saved flag kept 테이블 배치 and the database floor guard
 * locked. Tablet switches whose tablet is gone are cleared first (`syncTerminalReception`, best effort). Only those two
 * flags change, guarded by updated_at; any failure is left to the next read. Turning back on is always the owner's step.
 * Returns the readiness it saw (null when unknown).
 */
export async function clearReceptionWithoutReceivingPoints(menuId: string) {
  await requireMenuSitePermission(menuId, "menu.read");
  await syncTerminalReception(menuId).catch(() => null);
  const db = createAdminClient();
  const [{ data: site, error }, receiving] = await Promise.all([
    db.from("menu_sites").select("settings,updated_at").eq("id", menuId).maybeSingle(),
    loadReceivingReadiness([menuId]),
  ]);
  const ready = receiving?.get(menuId) ?? null;
  if (error || !site || !ready) return ready;
  const settings = readMenuOrderSettings(site.settings);
  const offOrders = settings.orderEnabled && !ready.orders, offCalls = settings.callEnabled && !ready.calls;
  if (!offOrders && !offCalls) return ready;
  const root = site.settings && typeof site.settings === "object" && !Array.isArray(site.settings) ? site.settings as Record<string, unknown> : {};
  const tableOrder = root.table_order && typeof root.table_order === "object" && !Array.isArray(root.table_order) ? root.table_order as Record<string, unknown> : {};
  let query = db.from("menu_sites").update({ settings: { ...root, table_order: { ...tableOrder,
    ...(offOrders ? { orderEnabled: false } : {}), ...(offCalls ? { callEnabled: false } : {}),
    receptionAutoOff: { ...settings.receptionAutoOff, ...(offOrders ? { orders: new Date().toISOString() } : {}), ...(offCalls ? { calls: new Date().toISOString() } : {}) } } } as Json }).eq("id", menuId);
  query = site.updated_at ? query.eq("updated_at", site.updated_at) : query.is("updated_at", null);
  await query.select("id").maybeSingle();
  return ready;
}

/**
 * The store-wide 태블릿·키오스크 후결제 switch left the settings screen (2026-12-14, user: "태블릿은 어차피 후결제만 …
 * 토글이 굳이 필요한가"): tablet orders are switched per table in 테이블 배치. A store that had it off keeps tablets
 * closed: every table's tablet order switch is turned off, then the store flag goes back to on (the only value the
 * screen can now save). Runs once per store, when a page reads the flag as off; failures are left to the next read.
 */
export async function retireStoreTerminalOrderSwitch(menuId: string) {
  await requireMenuSitePermission(menuId, "menu.read");
  const db = createAdminClient();
  const { data: site, error } = await db.from("menu_sites").select("settings,updated_at").eq("id", menuId).maybeSingle();
  if (error || !site || readMenuOrderSettings(site.settings).terminalOrderEnabled !== false) return false;
  const off = await db.from("menu_tables").update({ terminal_order_enabled: false }).eq("menu_site_id", menuId).eq("terminal_order_enabled", true);
  if (off.error) return false;
  const root = site.settings && typeof site.settings === "object" && !Array.isArray(site.settings) ? site.settings as Record<string, unknown> : {};
  const tableOrder = root.table_order && typeof root.table_order === "object" && !Array.isArray(root.table_order) ? root.table_order as Record<string, unknown> : {};
  let query = db.from("menu_sites").update({ settings: { ...root, table_order: { ...tableOrder, terminalOrderEnabled: true } } as Json }).eq("id", menuId);
  query = site.updated_at ? query.eq("updated_at", site.updated_at) : query.is("updated_at", null);
  const { data } = await query.select("id").maybeSingle();
  return Boolean(data);
}
