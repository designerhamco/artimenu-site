import { notFound } from "next/navigation";

import PhoneCheckStates from "./PhoneCheckStates";

import { Badge } from "@/app/components/ui/badge";
import { EditIcon } from "@/app/components/ui/edit-icon";
import { Eye, Globe } from "@/app/components/ui/site-icon";
import MenuSummaryCard from "@/components/mypage/MenuSummaryCard";
import { AmButton } from "@/components/renewal";
import ApplyOrderForm from "@/components/apply/ApplyOrderForm";
import AccountPageContent from "@/components/mypage/AccountPageContent";
import AccountInfoSection from "@/components/mypage/AccountInfoSection";
import { ApplicationDetail, ApplicationQueue } from "@/components/purchase-application/ApplicationAdmin";
import ApplicationCard from "@/components/purchase-application/ApplicationCard";
import { ApplicationSent } from "@/components/renewal/AmPurchaseApplication";
import { TemplateThumbnail } from "@/components/templates/TemplateCard";
import { catalogDesigns } from "@/lib/catalog-designs";
import { toPurchaseApplicationView } from "@/lib/purchase-application-view";
import { getAvailableTemplatesForService, getTemplateByKey } from "@/lib/templates";

export const metadata = { title: "Purchase application fixture", robots: { index: false, follow: false } };

const design = catalogDesigns.find(item => item.service === "basic" && item.kind === "standard")!;
const other = catalogDesigns.find(item => item.service === "basic" && item.id !== design.id)!;
const row = (status: string) => ({
  id: `sample-${status}`, status, slug: "artimenu-cafe", applicant_relation: "employee",
  submitted_at: "2026-12-31T05:20:00Z", reject_reason: status === "rejected" ? "위임장에 대표자 서명이 없어요" : null, approved_until: status === "approved" ? "2027-02-03T05:20:00Z" : null,
  order_payload: {
    menuName: "아티메뉴카페", restaurantName: "아티메뉴카페", desiredSlug: "artimenu-cafe", restaurantPhone: "02-1234-5678", restaurantAddress: "서울 성동구 예시로 1",
    buyerName: "김하나", buyerPhone: "010-1234-5678", buyerEmail: "hana@example.com", businessName: "아티메뉴카페", representativeName: "홍길동", businessNumber: "123-45-67890",
    businessOpeningDate: "2024-01-15", businessProfileId: "sample-profile", template_key: design.templateKey, menuDesignId: design.id, serviceTier: "operations",
    amount: 14800, promotion: { originalAmount: 20800, discountAmount: 6000 },
  },
});
const view = (status: string) => toPurchaseApplicationView(row(status));
const payment = { userId: "qa", storeId: null, billingChannelKey: null, trialAvailable: true, firstBillingDate: "2027년 2월 3일" };

function Apply({ open, changing = false }: { open?: string; changing?: boolean }) {
  return (
    <ApplyOrderForm templates={getAvailableTemplatesForService("basic")} userEmail="hana@example.com" userId="qa" storeId={process.env.NEXT_PUBLIC_PORTONE_STORE_ID ?? "qa"} channelKey="qa" billingChannelKey="qa" mockEnabled={false}
      initialTemplateKey={other.templateKey} initialMenuDesignId={other.id} monthlyFreeTrialAvailable monthlyFreeTrialFirstBillingDate="2027년 1월 31일"
      representativeCheckEnabled identityChannelKey={process.env.NEXT_PUBLIC_PORTONE_IDENTITY_CHANNEL_KEY ?? null} openApplication={open ? view(open) : null} initialChanging={changing} />
  );
}

/** 나란히 비교하려고 둔 평소의 메뉴판 카드 */
function RegularCard() {
  return <MenuSummaryCard cardKey="regular" lifecycle="active" name="아티메뉴식당" meta="베이직" thumbnail={<TemplateThumbnail template={getTemplateByKey(design.templateKey)} design={design} />}
    chips={<Badge>공개 중</Badge>} primaryAction={<AmButton block variant="primary"><EditIcon /><span>편집하기</span></AmButton>}
    secondaryActions={<><AmButton block><Eye aria-hidden="true" /><span>미리보기</span></AmButton><AmButton block><Globe aria-hidden="true" /><span>공개 메뉴판</span></AmButton><AmButton block><span>QR</span></AmButton></>} />;
}

/** 로컬 예시 화면만: 구매 신청과 대표자 확인. 저장하지 않는다. ?view=apply|check|open|change|sent|cards|account|queue|detail */
export default async function PurchaseApplicationFixture({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view: name = "cards", status = "reviewing" } = await searchParams;
  const now = String(status);
  const queueRow = { id: "1", status: "reviewing", representative_name: "홍길동", applicant_relation: "employee", applicant_name: "김하나", submitted_at: "2026-12-31T05:20:00Z", slug: "artimenu-cafe", businessName: "아티메뉴카페" };
  return (
    <main data-page-canvas="muted" className="am-apply-page min-h-screen">
      <div className="site-container">
        {name === "apply" ? <Apply /> : null}
        {name === "check" ? <PhoneCheckStates /> : null}
        {name === "open" ? <Apply open="reviewing" /> : null}
        {name === "change" ? <Apply open="approved" changing /> : null}
        {name === "sent" ? <ApplicationSent /> : null}
        {name === "cards" ? <AccountPageContent title="내 메뉴판" sidebar={<b>내 메뉴판</b>}><section className="site-menu-results"><div className="site-menu-card-list"><div><RegularCard /></div>{["reviewing", "rejected", "approved"].map(item => (
          <div key={item}><ApplicationCard application={view(item)} payment={payment} thumbnail={<TemplateThumbnail template={getTemplateByKey(design.templateKey)} design={design} />} /></div>
        ))}</div></section></AccountPageContent> : null}
        {name === "account" ? (
          <AccountInfoSection userId="qa" owner name="아티메뉴카페" accountName="아티메뉴카페" email="hana@example.com" avatarUrl={null} providerLabel="이메일" linkedProviderLabels={[]} canLinkKakao={false} createdAt="2026.12.01" lastSignInAt="2026.12.31"
            business={{ businessName: "아티메뉴카페", representativeName: "홍길동", registrationNumber: "123-45-*****", businessStatus: "계속사업자", taxType: "일반과세자", verified: true, verificationLabel: "인증 완료", verifiedAt: "2026.12.31" }}
            businessError={false} representativeCheck={{ method: now === "approved" ? "document" : null, application: view(now) }}
            contact={{ name: "김하나", phone: "010-1234-5678", email: "hana@example.com", loadFailed: false }} marketing={{ accepted: false, consentedAt: null, withdrawnAt: null }} deletion={{ hasActiveBusinessSubscription: false, hasAnyMenuSite: false }} />
        ) : null}
        {name === "queue" ? <div className="am am-pa-admin"><ApplicationQueue tab="reviewing" page={1} rows={[queueRow, { ...queueRow, id: "2", businessName: "예시식당", representative_name: "이몽룡", applicant_name: "성춘향", applicant_relation: "family" }]} counts={{ reviewing: 2, approved: 14, rejected: 3 }} /></div> : null}
        {name === "detail" ? <div className="am am-pa-admin"><ApplicationDetail
          application={{ ...row("reviewing"), business_registration_number: "1234567890", representative_name: "홍길동", applicant_name: "김하나", applicant_birth_date: "1995-08-15", business_profiles: { business_name: "아티메뉴카페", opening_date: "2024-01-15", business_status: "계속사업자" } } as never}
          documents={(["registration", "delegation", "representative_id"] as const).map(kind => ({ kind, name: kind, size: 1000, type: kind === "delegation" ? "application/pdf" : "image/jpeg", url: kind === "delegation" ? "#" : design.image }))} /></div> : null}
      </div>
    </main>
  );
}
