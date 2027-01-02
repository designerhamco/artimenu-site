import SitePageHeader from "@/components/layout/SitePageHeader";
import Footer from "@/app/components/layout/Footer";
import ApplyOrderForm from "@/components/apply/ApplyOrderForm";
import KakaoBrowserNotice from "@/components/apply/KakaoBrowserNotice";
import { AmApplyBarSpace } from "@/components/renewal/AmApply";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import { getDisplayCheckoutQaTemplates, isDisplayCheckoutQaEnabled } from "@/lib/display-checkout-qa";
import { isKakaoTalkBrowser } from "@/lib/kakao-in-app-browser";
import { getPublicPortOneConfig } from "@/lib/portone";
import {
  getCheckoutTemplatesWithMochaForestQa,
  isMochaForestCheckoutSafeMockEnabled,
} from "@/lib/server/mocha-forest-checkout-qa";
import { createClient } from "@/lib/supabase/server";
import { getAvailableTemplatesForService } from "@/lib/templates";
import type { BasicProductKey } from "@/lib/payments";
import {
  formatBusinessFreeTrialFirstBillingDate,
  getBusinessFreeTrialPeriod,
} from "@/lib/business-free-trial";
import { getBusinessFreeTrialEligibility } from "@/lib/server/business-free-trial-eligibility";
import { getOpenPurchaseApplication, isRepresentativeCheckEnabled } from "@/lib/server/purchase-application-service";
import { toPurchaseApplicationView } from "@/lib/purchase-application-view";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

type PaidApplyService = "menu" | "screen" | "order";

const PAID_APPLY_COPY: Record<
  PaidApplyService,
  {
    title: string;
    description: string;
    note?: string;
  }
> = {
  menu: {
    title: "베이직·다이닝 신청",
    description: "구독할 디자인 템플릿을 선택하고 매장 정보를 확인해 주세요.",
  },
  screen: {
    title: "아티메뉴 디스플레이 신청",
    description: "구독할 디스플레이 템플릿을 선택하고 설치할 매장 정보를 확인해 주세요.",
  },
  order: {
    title: "아티메뉴 오더 1.0 신청/결제",
    description:
      "QR로 주문하고 주방까지 바로 연결되는 오더 시스템 도입을 위한 결제신청형 페이지입니다.",
    note:
      "현재는 기존 신청/결제 흐름을 기반으로 접수되며, POS 사용 여부, 테이블 수, 주방 대시보드 등 오더 전용 입력 항목은 다음 단계에서 확장할 수 있습니다.",
  },
};

type PaidApplyPageProps = {
  serviceType: PaidApplyService;
  nextPath?: string;
  initialRecoverPaymentId?: string;
  initialRecoverSubscriptionId?: string;
  initialBasicProductKey?: BasicProductKey;
  initialTemplateKey?: string;
  initialMenuDesignId?: string;
  /** 진행 중인 신청의 내용을 바꾸러 왔는지 */
  initialChanging?: boolean;
};

export default async function PaidApplyPage({
  serviceType,
  nextPath,
  initialRecoverPaymentId,
  initialRecoverSubscriptionId,
  initialBasicProductKey,
  initialTemplateKey,
  initialMenuDesignId,
  initialChanging = false,
}: PaidApplyPageProps) {
  // 로그인하거나 정보를 적기 전에 먼저 알린다.
  if (isKakaoTalkBrowser((await headers()).get("user-agent"))) {
    return (
      <>
        <OfficialSiteNavbar />
        <main className="min-h-screen"><div className="site-container"><KakaoBrowserNotice /></div></main>
        <Footer />
      </>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/sign-in?next=${encodeURIComponent(nextPath ?? `/apply/${serviceType}`)}`);
  }

  const copy = PAID_APPLY_COPY[serviceType];
  const portOneConfig = getPublicPortOneConfig();
  const templateServiceType = serviceType === "screen" ? "display" : "basic";
  const displayCheckoutQaEnabled = serviceType === "screen" && isDisplayCheckoutQaEnabled();
  const availableTemplates = getAvailableTemplatesForService(templateServiceType);
  const templates = displayCheckoutQaEnabled
    ? getDisplayCheckoutQaTemplates()
    : serviceType === "menu"
      ? getCheckoutTemplatesWithMochaForestQa(availableTemplates, templateServiceType)
      : availableTemplates;
  // 대표자 확인 (2027-01-01): 꺼져 있으면 신청을 읽지 않고 지금 방식 그대로 산다.
  const representativeCheckEnabled = (serviceType === "menu" || serviceType === "screen") && isRepresentativeCheckEnabled();
  const openApplication = representativeCheckEnabled ? await getOpenPurchaseApplication(user.id) : null;
  let monthlyFreeTrialAvailable = false;

  if (serviceType === "menu" || serviceType === "screen") {
    try {
      const eligibility = await getBusinessFreeTrialEligibility(user.id, undefined, undefined, openApplication?.business_registration_number);
      monthlyFreeTrialAvailable = eligibility.eligible;
    } catch (error) {
      console.error("[paid-apply] free trial eligibility check failed", {
        userId: user.id,
        message: error instanceof Error ? error.message : "unknown",
      });
    }
  }

  const freeTrialPeriod = getBusinessFreeTrialPeriod();

  const orderForm = (
    <ApplyOrderForm
      templates={templates}
      userEmail={user.email ?? ""}
      userId={user.id}
      storeId={portOneConfig.storeId}
      channelKey={portOneConfig.channelKey}
      billingChannelKey={portOneConfig.billingChannelKey}
      mockEnabled={portOneConfig.mockEnabled}
      mochaForestCheckoutSafeMockEnabled={serviceType === "menu" && isMochaForestCheckoutSafeMockEnabled()}
      serviceType={serviceType}
      displayCheckoutQaEnabled={displayCheckoutQaEnabled}
      initialBasicProductKey={initialBasicProductKey}
      initialTemplateKey={initialTemplateKey}
      initialMenuDesignId={initialMenuDesignId}
      monthlyFreeTrialAvailable={monthlyFreeTrialAvailable}
      monthlyFreeTrialFirstBillingDate={formatBusinessFreeTrialFirstBillingDate(freeTrialPeriod.endsAt)}
      representativeCheckEnabled={representativeCheckEnabled}
      identityChannelKey={representativeCheckEnabled ? portOneConfig.identityChannelKey : null}
      openApplication={openApplication ? toPurchaseApplicationView(openApplication) : null}
      initialChanging={initialChanging}
      initialRecoverPaymentId={initialRecoverPaymentId}
      initialRecoverSubscriptionId={initialRecoverSubscriptionId}
    />
  );

  // Basic · Dining (2026-12-04, Apply canvas): muted canvas, the renewal layout owns the title; the fixed
  // bottom bar on phones needs clearance after the footer.
  if (serviceType === "menu" || serviceType === "screen") {
    return (
      <>
        <OfficialSiteNavbar />
        <main data-page-canvas="muted" className="am-apply-page min-h-screen">
          <div className="site-container">{orderForm}</div>
        </main>
        <Footer />
        <AmApplyBarSpace />
      </>
    );
  }

  return (
    <>
      <OfficialSiteNavbar />
      <main className="site-checkout-page site-page-spacing-compact min-h-screen text-zinc-950">
        <div className="site-container">
          <SitePageHeader title={copy.title} />

          {orderForm}
        </div>
      </main>
      <Footer />
    </>
  );
}
