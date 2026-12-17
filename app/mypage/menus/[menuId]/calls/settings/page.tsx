import { redirect } from "next/navigation";
import type { Metadata } from "next";
import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import { AmNotice } from "@/components/renewal";
import OperationalSoundSettings from "@/components/mypage/OperationalSoundSettings";
import Link from "next/link";
import { AmOpsCard, AmOpsSettingRow, AmOpsSummary } from "@/components/renewal/AmOps";
import { AmOpsSettingsLayout, AmOpsSettingsLinks } from "@/components/renewal/AmOpsSettingsNav";
import { callSettingsLinks, orderSettingsLinks } from "@/components/mypage/operation-settings-links";
import { loadOperationSettingsPage } from "@/lib/server/operation-settings-page";
import { listStaffCallItems } from "@/lib/server/call-item-service";
import { getDiningTemplateTier } from "@/lib/dining-product-tiers";
import CallItemManager from "../CallItemManager";
import OrderSettingsForm from "../../order-settings/OrderSettingsForm";

export const metadata: Metadata = { title: "호출 설정 | 아티메뉴", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function CallSettingsPage({ params, searchParams }: { params: Promise<{ menuId: string }>; searchParams?: Promise<{ tab?: string | string[] }> }) {
  const { menuId } = await params;
  const query = await searchParams, tab = Array.isArray(query?.tab) ? query.tab[0] : query?.tab;
  // 호출 항목 is part of this page now (2026-12-13); old ?tab=items links land on its card.
  if (tab === "items") redirect(`/mypage/menus/${menuId}/calls/settings#call-items`);
  const { operations, site, data, canManageDevices } = await loadOperationSettingsPage(menuId, "calls", { includeConfiguration: true, includeDevices: false });
  const canManageCallItems = site.permissions.includes("call.manage");
  const items = canManageCallItems ? await listStaffCallItems({ menuSiteId: menuId, includeInactive: true }) : [];
  return <StoreOperationsShell sites={operations.sites} selectedSite={site} activeSection="call-settings" titleMeta="주문 · 호출 · 알림을 한곳에서" look="editorial">
    <div className="am-ops-page am-st">
      <AmOpsSettingsLayout nav={<>
        <AmOpsSettingsLinks label="주문 설정" items={orderSettingsLinks(site)} />
        <AmOpsSettingsLinks label="호출 설정" items={callSettingsLinks(site, "settings")} />
      </>}>
      {/* 지금 적용 중 on the right, like 주문 설정 (2026-12-14 설정 검토). */}
      <div className="am-ops-settings" data-summary="true">
      <div className="am-ops-settings-cards am-ops-callset">
      {/* 전체 호출 → 테이블마다 호출 받기 → 호출 항목 → 알림 · 소리 (2026-12-13, user: "테이블마다 호출 받기는 전체호출 바로 아래"). */}
      {data ? <OrderSettingsForm menuId={menuId} section="calls" settings={data.settings} runtime={data.runtime} published={site.status === "published"} activeTablesReady={site.activeTablesReady} receivingReady={site.receivingReady?.calls} />
        : <AmNotice tone="info">호출 사용 여부는 사장님이 변경할 수 있어요. {canManageCallItems ? "호출 항목은 아래에서 바꿀 수 있어요." : canManageDevices ? "기기 연결은 ‘테이블·키오스크 관리’에서 관리하세요." : ""}</AmNotice>}
      {/* 테이블마다 호출 받기는 테이블·키오스크 한 곳에서 (2026-12-13, user: "테이블 키오스크에 있으니까 설정에 굳이"). */}
      {canManageDevices ? <AmOpsCard title="테이블별 설정">
        <AmOpsSettingRow label="테이블마다 켜고 끄기" description="손님 휴대폰(QR)과 공용 태블릿 호출은 테이블 배치에서 테이블을 눌러 정해요.">
          <Link className="am-btn" href={`/mypage/menus/${menuId}/tables`}>테이블 배치로</Link>
        </AmOpsSettingRow>
      </AmOpsCard> : null}
      <div id="call-items" className="am-ops-anchor">{canManageCallItems ? <CallItemManager key={JSON.stringify(items)} menuSiteId={menuId} items={items} service={getDiningTemplateTier(site.templateKey) === "multi" ? "dining" : "basic"} /> : null}</div>
      {/* 알림 · 소리는 주문 설정 › 알림 · 소리 한 곳에서 (2026-12-13, user: "화면이 중복인거같지 않아?" → 추천대로).
          그 탭을 열 수 없는 사람(주문 없이 호출만)에게만 여기서 판을 보여 줘요. */}
      {/* 알림 · 소리 is set in 주문 설정 › 알림 · 소리 (also in the settings list on the left); no link card here (2026-12-14, user: "여기에 꼭 있어야하는가"). */}
      {orderSettingsLinks(site).length ? null
        : data || site.operationAccess.calls ? <OperationalSoundSettings menuSiteId={menuId} kinds={["calls", ...(site.operationAccess.pickup ? ["pickup" as const] : [])]} saveMode={data ? "inline" : "bar"} /> : null}
      </div>
      <AmOpsSummary rows={[
        ...(data ? [["호출 받기", data.settings.callEnabled ? "켜짐" : "꺼짐"] as [string, string]] : []),
        ...(canManageCallItems ? [["호출 항목", `${items.filter(item => item.active).length}개 사용`] as [string, string]] : []),
        ...(orderSettingsLinks(site).length ? [] : [["알림 · 소리", "기기마다 따로 정해요"] as [string, string]]),
      ]} />
      </div>
      </AmOpsSettingsLayout>
    </div>
  </StoreOperationsShell>;
}
