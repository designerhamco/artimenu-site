import SitePageHeader from "@/components/layout/SitePageHeader";
import Link from "next/link";
import { redirect } from "next/navigation";

import Footer from "@/app/components/layout/Footer";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import BusinessPlanConvertPanel from "@/components/mypage/BusinessPlanConvertPanel";
import { getPublicMenuUrl } from "@/lib/menu-url";
import { getPublicPortOneConfig } from "@/lib/portone";
import { createClient } from "@/lib/supabase/server";
import { getMenuDesignDisplayName } from "@/lib/menu-design-identity";
import type { Json } from "@/lib/supabase/types";
import { Badge } from "@/app/components/ui/badge";

type PageProps = {
  params: Promise<{ menuId: string }>;
};

type MenuSite = {
  id: string;
  user_id: string;
  name: string | null;
  slug: string | null;
  template_key: string | null;
  status: string | null;
  settings: Json | null;
};

type ServiceEntitlement = {
  id: string | null;
  menu_site_id: string | null;
  plan_type: string | null;
  billing_type: string | null;
  billing_cycle?: string | null;
  status: string | null;
  access_expires_at: string | null;
  expired_at: string | null;
  data_retention_until: string | null;
  deleted_scheduled_at: string | null;
};

type TrialInfo = {
  source: "service_entitlements" | "settings";
  planType: string;
  billingType: string;
  status: string;
  accessExpiresAt: string;
  dataRetentionUntil: string;
  deletedScheduledAt: string;
};

function getRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function getRecordString(record: Record<string, unknown>, key: string) {
  const value = record[key];
  return typeof value === "string" ? value : "";
}

function formatDate(date: string | null | undefined) {
  if (!date) {
    return "-";
  }

  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(date));
}

function getStatusLabel(status: string | null | undefined) {
  const labels: Record<string, string> = {
    draft: "작성중",
    published: "공개중",
    private: "비공개",
    unpublished: "비공개",
    archived: "보관됨",
    expired: "만료됨",
  };

  return status ? labels[status] ?? status : "상태 미확인";
}

function getEntitlementString(entitlement: ServiceEntitlement | undefined, key: keyof ServiceEntitlement) {
  const value = entitlement?.[key];
  return typeof value === "string" ? value : "";
}

function getTrialInfo(menuSite: MenuSite, entitlement?: ServiceEntitlement): TrialInfo | null {
  const entitlementPlanType = getEntitlementString(entitlement, "plan_type");

  if (entitlementPlanType) {
    return {
      source: "service_entitlements",
      planType: entitlementPlanType,
      billingType: getEntitlementString(entitlement, "billing_type"),
      status: getEntitlementString(entitlement, "status"),
      accessExpiresAt: getEntitlementString(entitlement, "access_expires_at"),
      dataRetentionUntil: getEntitlementString(entitlement, "data_retention_until"),
      deletedScheduledAt: getEntitlementString(entitlement, "deleted_scheduled_at"),
    };
  }

  const settings = getRecord(menuSite.settings);
  const planType = getRecordString(settings, "plan_type");

  if (!planType) {
    return null;
  }

  return {
    source: "settings",
    planType,
    billingType: getRecordString(settings, "payment_type"),
    status: "",
    accessExpiresAt: getRecordString(settings, "access_expires_at"),
    dataRetentionUntil: getRecordString(settings, "data_retention_until"),
    deletedScheduledAt: "",
  };
}

async function getServiceEntitlements(supabase: Awaited<ReturnType<typeof createClient>>, menuId: string) {
  const result = await supabase
    .from("service_entitlements")
    .select("id, menu_site_id, plan_type, billing_type, billing_cycle, status, access_expires_at, expired_at, data_retention_until, deleted_scheduled_at")
    .eq("menu_site_id", menuId);

  if (!result.error || !result.error.message.includes("billing_cycle")) {
    return {
      data: (result.data ?? []) as ServiceEntitlement[],
      error: result.error,
    };
  }

  const fallbackResult = await supabase
    .from("service_entitlements")
    .select("id, menu_site_id, plan_type, billing_type, status, access_expires_at, expired_at, data_retention_until, deleted_scheduled_at")
    .eq("menu_site_id", menuId);

  return {
    data: (fallbackResult.data ?? []) as ServiceEntitlement[],
    error: fallbackResult.error,
  };
}

export default async function ConvertPersonalTrialPage({ params }: PageProps) {
  const { menuId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/sign-in?next=/mypage/menus/${menuId}/convert`);
  }

  const { data: menuSite } = await supabase
    .from("menu_sites")
    .select("id, user_id, name, slug, template_key, status, settings")
    .eq("id", menuId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!menuSite) {
    redirect("/mypage?error=menu-convert-not-allowed");
  }

  const typedMenuSite = menuSite as MenuSite;
  const { data: entitlements, error: entitlementsError } = await getServiceEntitlements(supabase, menuId);
  const businessEntitlement = entitlements.find((entitlement) => entitlement.plan_type === "business_basic");

  if (businessEntitlement) {
    redirect("/mypage?info=already-business-plan");
  }

  const personalTrialEntitlement = entitlements.find((entitlement) => entitlement.plan_type === "personal_trial");
  const trialInfo = getTrialInfo(typedMenuSite, personalTrialEntitlement);

  if (!trialInfo || trialInfo.planType !== "personal_trial") {
    redirect("/mypage?error=not-personal-trial");
  }

  const isPendingDelete = trialInfo.status === "pending_delete" || Boolean(trialInfo.deletedScheduledAt);
  const publicUrl = typedMenuSite.slug ? getPublicMenuUrl(typedMenuSite.slug) : "공개 주소 미설정";
  const portOneConfig = getPublicPortOneConfig();

  return (
    <>
      <OfficialSiteNavbar />
      <main className="site-management-scope site-gutter site-page-spacing-compact min-h-screen bg-white text-zinc-950">
        <div className="mx-auto w-full max-w-[var(--site-content-width)]">
          <SitePageHeader title="월 구독 전환" align="start" descriptionPurpose="content"
            description="새 메뉴판을 만들지 않고, 기존 개인 체험 메뉴판을 그대로 이어서 월 구독으로 전환합니다."
            breadcrumbs={[{ label: "마이페이지", href: "/mypage" }, { label: "내 메뉴판", href: "/mypage?tab=menus" }, { label: "월 구독 전환" }]}
            actions={<Link href="/mypage" className="site-button site-button-secondary">마이페이지로 돌아가기</Link>} />

          <section className="site-card mb-6 p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-start">
              <div>
                <h2 className="type-subsection-title">{typedMenuSite.name || "이름 없는 메뉴판"}</h2>
                <p className="mt-2 break-all text-copy font-medium text-zinc-500">{publicUrl}</p>
              </div>
              <Badge>
                {isPendingDelete ? "복구 가능 기간 종료" : trialInfo.status === "expired" ? "체험 기간 종료" : "개인 체험"}
              </Badge>
            </div>
            <dl className="mt-6 grid gap-4 md:grid-cols-4">
              <InfoItem label="현재 상태" value={getStatusLabel(typedMenuSite.status)} />
              <InfoItem label="템플릿" value={typedMenuSite.template_key ? getMenuDesignDisplayName(typedMenuSite.template_key, null, typedMenuSite.settings) : "-"} />
              <InfoItem label="체험 만료일" value={formatDate(trialInfo.accessExpiresAt)} />
              <InfoItem label="보관 만료일" value={formatDate(trialInfo.dataRetentionUntil)} />
            </dl>
            {entitlementsError && (
              <p className="site-notice site-notice-warning mt-4 p-4">
                이용 상태 정보를 완전히 불러오지 못해 일부 정보는 메뉴판 저장값 기준으로 표시됩니다: {entitlementsError.message}
              </p>
            )}
          </section>

          {isPendingDelete ? (
            <section className="rounded-none bg-amber-50 p-8 text-center">
              <h2 className="type-subsection-title text-amber-900">고객지원 문의가 필요합니다</h2>
              <p className="mx-auto mt-3 max-w-2xl break-keep text-copy font-medium leading-relaxed text-amber-800">
                복구 가능 기간이 종료되었습니다. 데이터 복구 가능 여부는 고객지원으로 문의해주세요.
              </p>
              <Link href="/mypage/inquiries" className="site-button site-button-outline mt-6 inline-flex items-center justify-center">
                고객지원 문의
              </Link>
            </section>
          ) : (
            <BusinessPlanConvertPanel
              menuSiteId={menuId}
              storeId={portOneConfig.storeId}
              billingChannelKey={portOneConfig.billingChannelKey}
            />
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-none bg-zinc-50 p-4">
      <dt className="text-support font-medium uppercase tracking-[0.18em] text-zinc-400">{label}</dt>
      <dd className="mt-2 break-keep text-copy font-medium text-zinc-900">{value}</dd>
    </div>
  );
}
