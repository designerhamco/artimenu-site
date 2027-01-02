import { notFound } from "next/navigation";
import WindowsConnectorBridge from "@/components/mypage/WindowsConnectorBridge";
import Link from "next/link";
import { AmOpsBrandMark, AmOpsShell, type AmOpsNavItem } from "@/components/renewal/AmOpsShell";
import { StCard, StRow, StSummary } from "@/components/renewal/AmSt";
import { AmOpsSettingsLayout, AmOpsSettingsLinks } from "@/components/renewal/AmOpsSettingsNav";
import OrderSettingsCategories from "@/components/mypage/OrderSettingsCategories";
import OrderSettingsForm from "@/app/mypage/menus/[menuId]/order-settings/OrderSettingsForm";
import OrderPrepaySettings from "@/components/mypage/OrderPrepaySettings";
import PostpayTerminalSettings from "@/components/mypage/PostpayTerminalSettings";
import OperationalSoundSettings from "@/components/mypage/OperationalSoundSettings";
import ReceiptPrintSettings from "@/components/mypage/ReceiptPrintSettings";
import OrderReadyNotificationSettings from "@/components/mypage/OrderReadyNotificationSettings";
import OrderAlimtalkAutoSettings from "@/components/mypage/OrderAlimtalkAutoSettings";
import AlimtalkWalletSettings from "@/components/mypage/AlimtalkWalletSettings";
import CallItemManager from "@/app/mypage/menus/[menuId]/calls/CallItemManager";
import { orderSettingsTab } from "@/components/mypage/operation-settings-links";
import { ALIMTALK_BILLING_TERMS_VERSION } from "@/lib/alimtalk-billing-policy";
import { Bell, CreditCard, MessageCircle, Receipt, Volume2 } from "@/app/components/ui/site-icon";

export const metadata = { title: "Settings fixture", robots: { index: false, follow: false } };
const SITE = "00000000-0000-4000-8000-0000000000c1";

async function noop() { "use server"; return {}; }

/** Local sample data only: 설정 (주문 · 결제 · 알림톡 · 이 기기, ?view=calls for 호출, ?guide=1 as REAL MATCHA for 이용가이드). Saves nothing. */
export default async function SettingsFixture({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const query = await searchParams;
  const guide = query.guide === "1", store = guide ? "REAL MATCHA" : "메종 마레 성수";
  const tab = typeof query.tab === "string" ? query.tab : undefined;
  const items: AmOpsNavItem[] = [
    { key: "home", label: "요약", group: "home", href: "#" },
    { key: "orders", label: "카운터", group: "live", href: "#" },
    { key: "kitchen", label: "주방", group: "live", href: "#" },
    { key: "pickup", label: "픽업 요청", group: "live", href: "#" },
    { key: "calls", label: "호출 처리", group: "live", href: "#" },
    { key: "tables", label: "테이블 배치", group: "manage", href: "#" },
    { key: "sales", label: "매출", group: "manage", href: "#" },
    { key: "settings", label: "설정", group: "manage", href: "#", active: true },
  ];
  const settings = { orderEnabled: query.off !== "1", callEnabled: query.off !== "1", mobilePrepayVisible: true, postpayEnabled: true, orderableCourseIds: [], customerCheckout: "both" as const, customerPhone: "required" as const, terminalPhone: "hidden" as const, autoAccept: false, acceptReminderMinutes: 3 as const, fulfillment: "serving" as const };
  const orderLinks = [
    { key: "payment", label: "주문", icon: <Receipt />, href: "/__qa/ops-settings" },
    { key: "pay", label: "결제", icon: <CreditCard />, href: "/__qa/ops-settings?tab=pay", meta: "테스트 중" },
    { key: "ready", label: "알림톡", icon: <MessageCircle />, href: "/__qa/ops-settings?tab=ready" },
    { key: "notifications", label: "이 기기", icon: <Volume2 />, href: "/__qa/ops-settings?tab=notifications", meta: "알림 · 인쇄" },
  ];
  const callLinks = [{ key: "calls", label: "호출", icon: <Bell />, href: "/__qa/ops-settings?view=calls", active: query.view === "calls" }];
  const now = new Date().toISOString();
  const wallet = { balance: 0, reserved: 0, frozen: false, unitPrice: 15, checkoutEnabled: false, message: "충전 결제와 요금 안내를 검수하고 있어요. 실제 카드 결제는 아직 열리지 않았어요.", termsVersion: ALIMTALK_BILLING_TERMS_VERSION, refunds: [], pendingTopups: [],
    entries: [{ id: "e1", kind: "charge" as const, amount: 15, balance: 9985, reserved: 0, createdAt: now, menuName: "메종 마레", orderNumber: 24 }, { id: "e2", kind: "topup" as const, amount: 10000, balance: 10000, reserved: 0, createdAt: now, menuName: "메종 마레", orderNumber: null }] };
  const body = query.view === "calls" ? <AmOpsSettingsLayout nav={<>
      <AmOpsSettingsLinks label="주문 설정" items={orderLinks} />
      <AmOpsSettingsLinks label="호출 설정" items={callLinks} />
    </>}>
      <div className="am-st-settings" data-summary="true">
        <div className="am-st-settings-cards am-st-callset">
          <OrderSettingsForm menuId={SITE} section="calls" settings={settings} runtime={{ calls: true, orders: true }} published activeTablesReady receivingReady />
          <StCard title="테이블별 설정"><StRow label="테이블마다 켜고 끄기" description="손님 휴대폰(QR)과 공용 태블릿 호출은 테이블 배치에서 테이블을 눌러 정해요."><Link className="am-btn" href="#">테이블 배치로</Link></StRow></StCard>
          <div id="call-items" className="am-st-anchor"><CallItemManager menuSiteId={SITE} items={["주문 요청", "계산 요청", "와인 문의", "물 요청", "기타 요청"].map((label, index) => ({ key: `k${index}`, label, sortOrder: index, active: true }))} /></div>
        </div>
        <StSummary rows={[["호출 받기", "켜짐"], ["호출 항목", "5개 사용"]]} />
      </div>
    </AmOpsSettingsLayout>
    : <OrderSettingsCategories initialCategory={orderSettingsTab(tab)} payMeta={guide ? undefined : "테스트 중"} callLinks={callLinks}
      payment={<OrderSettingsForm menuId={SITE} section="orders" settings={settings} runtime={{ calls: true, orders: true }} published activeTablesReady receivingReady prepayReady={false}
        extra={<div id="kitchen-assign" className="am-st-anchor"><StCard title="조리 담당" flush tools={<a className="am-link" href="#">담당 표는 주방 화면에서</a>}><p>개발용 화면이라 스위치는 운영 화면에서 확인해요.</p></StCard></div>} />}
      pay={<div className="am-st-pay">
        <OrderPrepaySettings menuId={SITE} initial={{ available: true, live: null, test: { environment: "test", provider: "toss", clientKeyMasked: "test_ck_••••vnO9", secretLast4: "vnO9", status: "verified", verifiedAt: now, testPassedAt: now, webhookToken: "44e0e856b02d429abdc9cb653f89f0bfe27f2fc461b6409595be0d7dc382fa1e", updatedAt: now } }}
          actions={{ save: noop, disconnect: noop, startTest: noop }} />
        <PostpayTerminalSettings />
      </div>}
      notifications={<div className="am-st-device">
        <OperationalSoundSettings menuSiteId={SITE} kinds={["orders", "calls", "pickup"]} acceptReminder={{ autoAccept: false, minutes: 3, href: "#" }} />
        <ReceiptPrintSettings menuSiteName={store} kitchenPath="#" />
      </div>}
      ready={<div className="am-st-readygrid">
        <OrderReadyNotificationSettings initial={{ available: true, connection: null, categories: [] }} action={noop} />
        <OrderAlimtalkAutoSettings initial={{ auto: false, lowBalanceAlert: 10 }} connected={false} empty={false} action={noop} />
        <AlimtalkWalletSettings initial={wallet} menuId={SITE} action={noop} foldHistory compact />
      </div>} />;
  return <AmOpsShell canvas="muted" look="editorial" title="설정" meta="주문 · 호출 · 알림을 한곳에서" items={items}
    brand={<AmOpsBrandMark name={store} colorKey={SITE} />} selector={<span className="am-ops-site-name">{store}</span>}>
    <WindowsConnectorBridge />
    <div className="am-st">{body}</div>
  </AmOpsShell>;
}
