import { notFound } from "next/navigation";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import AccountPageContent from "@/components/mypage/AccountPageContent";
import BillingHistoryPanel, { type BillingHistoryEntry, type UnpaidSubscriptionEntry } from "@/components/mypage/BillingHistoryPanel";
import { MypageAccountCard, MypageNavigation, MypageSignOut } from "@/components/mypage/MypageSidebar";
import { AmScope, AmSegTabs } from "@/components/renewal/account";

export const metadata = { title: "Billing fixture", robots: { index: false, follow: false } };

const MENU = { name: "REAL MATCHA", path: "/menu/real-matcha" };
const PAID = [["2026. 12. 20. 오전 09:12", "2026-12-20T00:12:00Z", "20261220"], ["2026. 11. 20. 오전 09:11", "2026-11-20T00:11:00Z", "20261120"], ["2026. 10. 20. 오전 09:12", "2026-10-20T00:12:00Z", "20261020"]];

/** 로컬 예시 화면만: 구독/결제 내역. 결제하거나 해지하지 않는다. 값의 모양은 app/mypage/page.tsx와 같게 둔다. ?view=active|canceled|trial|trial-canceled|trial-ended */
export default async function BillingFixture({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view = "active" } = await searchParams, canceled = view.endsWith("canceled"), trial = view.startsWith("trial"), ended = view === "trial-ended";
  const entries: BillingHistoryEntry[] = PAID.map(([paidAtLabel, paidAt, id]) => ({
    id, paidAtLabel, paidAt,
    productName: "아티메뉴 베이직 월결제", productKey: "business_basic_single_monthly", serviceType: "basic", serviceTypeLabel: "베이직",
    billingMethod: "monthly", billingMethodLabel: "월결제 · 정기결제", paymentMethod: "card", paymentMethodLabel: "NHN KCP 카드 정기결제", pgLabel: "NHN KCP 카드 정기결제",
    statusBucket: "paid", statusLabel: "결제 완료", statusTone: "success", paymentStatusBucket: "paid", paymentStatusLabel: "결제 완료", paymentStatusTone: "success",
    serviceStatusBucket: canceled ? "cancel_scheduled" : "active", serviceStatusLabel: canceled ? "해지예약중" : "이용중", serviceStatusTone: canceled ? "warning" : "success",
    amountLabel: "₩14,800", originalAmountLabel: "₩14,800", paymentIdLabel: `example-${id}`, receiptUrl: "https://example.com/receipt",
    menuName: MENU.name, menuSlug: "real-matcha", menuPath: MENU.path, renewalLabel: "다음 결제 예정일", renewalDateLabel: "2027.01.20",
    supportMessage: canceled ? "다음 결제일부터 자동결제가 중단될 예정이며, 현재는 이용할 수 있어요." : null,
    subscriptionManagement: {
      subscriptionId: "guide", productName: "아티메뉴 베이직 월결제", menuName: MENU.name, menuStatus: "공개중", amountLabel: "₩14,800", billingCycleLabel: "월결제",
      nextBillingLabel: "2027.01.20", periodEndLabel: "2027.01.20", status: "active", statusLabel: "이용 중", cancelAtPeriodEnd: canceled, cancelRequestedLabel: canceled ? "2027. 01. 02. 오전 10:00" : "-",
      pgLabel: "NHN KCP 카드 정기결제", serviceEntitlementLabel: "이용 중", canManage: true, defaultOpen: false, billingMethod: "monthly",
      tierChange: { menuSiteId: "guide", tierLabel: "③ 매장 운영", scheduledLabel: null, autoOpen: false, initialTier: null },
    },
  } as BillingHistoryEntry));
  const management = entries[0].subscriptionManagement!;
  const unpaid: UnpaidSubscriptionEntry = {
    id: "trial", productName: management.productName, menuName: MENU.name, menuPath: MENU.path, amountLabel: management.amountLabel, dateLabel: canceled || ended ? "결제 없음" : "첫 결제 전", methodLabel: ended ? "월결제" : "30일 무료 체험",
    statusLabel: ended ? "보관중" : canceled ? "해지예약중" : "무료 체험 중", statusTone: canceled || ended ? "warning" : "success",
    message: ended ? "2027.04.20까지 복구 가능" : canceled ? "첫 결제는 진행되지 않아요. 2027.01.20까지 그대로 쓸 수 있어요." : "첫 결제 예정일은 2027.01.20이에요. 그 전에 해지하면 결제되지 않아요.",
    restoreSubscription: ended ? { menuSiteId: "guide", menuName: MENU.name, menuPath: MENU.path, serviceTypeLabel: "베이직", retentionLabel: "2027.04.20까지 복구 가능", options: [] } : null,
    subscriptionManagement: ended ? null : { ...management, freeTrial: true },
  };
  return (
    <>
      <OfficialSiteNavbar showSupportLauncher={false} />
      <main className="site-management-scope site-account-page site-page-spacing-compact min-h-screen bg-white text-zinc-950" data-page-canvas="muted">
        <AccountPageContent sidebar={<>
          <MypageAccountCard userId="guide-owner" name="리얼말차" email="owner@example.com" role="사장" aiCredits={30} staffCount={1} />
          <MypageNavigation active="payments" totalMenuCount={1} canShowOwnerCommerce />
          <MypageSignOut />
        </>} title="구독/결제 내역">
          <section id="payment-history">
            <AmScope>
              <BillingHistoryPanel entries={trial ? [] : entries} unpaidSubscriptions={trial ? [unpaid] : []}
                tabs={<AmSegTabs label="구독/결제 내역 탭" items={[{ label: "결제내역", href: "?", active: true }, { label: "AI 크레딧", href: "?tab=ai", active: false }, { label: "알림톡", href: "?tab=alimtalk", active: false }]} />}
                menuSchedules={canceled ? [{ key: "guide", menuName: MENU.name, menuPath: MENU.path, dates: [{ label: "이용 종료 예정일", value: "2027.01.20" }] }] : []} />
            </AmScope>
          </section>
        </AccountPageContent>
      </main>
    </>
  );
}
