import SitePageHeader from "@/components/layout/SitePageHeader";
import { Check } from "@/app/components/ui/site-icon";
import Link from "next/link";
import { redirect } from "next/navigation";

import Footer from "@/app/components/layout/Footer";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import PendingSubmitButton from "@/components/mypage/menu-editor/PendingSubmitButton";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import {
  canImportIntoMenuCatalogTarget,
  getMenuCatalogImportModeDescription,
  getMenuCatalogImportModeLabel,
  MENU_CATALOG_CONFIRMATION,
  MENU_CATALOG_DISCONNECT_CONFIRMATION,
  MENU_CATALOG_IMPORT_MODES,
  MENU_CATALOG_LINKED_SHARED_FIELDS,
  MENU_CATALOG_MENU_SPECIFIC_FIELDS,
} from "@/lib/menu-catalog";
import { createClient } from "@/lib/supabase/server";
import { getMenuDesignDisplayName } from "@/lib/menu-design-identity";

import { disconnectMenuSiteContentAction, importMenuSiteContentAction } from "./actions";
import { Badge } from "@/app/components/ui/badge";

type PageProps = {
  params: Promise<{ menuId: string }>;
  searchParams: Promise<{ error?: string | string[]; message?: string | string[] }>;
};

type ContentLinkRow = {
  source_menu_site_id: string;
  target_menu_site_id: string;
  mode: "linked" | "independent";
  status: "active" | "copied" | "disconnected";
  created_at: string;
};

type ContentLinkFilter = {
  eq: (column: string, value: string) => ContentLinkFilter;
  maybeSingle: () => Promise<{ data: ContentLinkRow | null; error: { message: string } | null }>;
};

type UntypedContentLinkClient = {
  from: (table: string) => {
    select: (columns: string) => ContentLinkFilter;
  };
};

function getFirstSearchParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function getStatusLabel(status: string) {
  const labels: Record<string, string> = {
    draft: "작성중",
    published: "공개중",
    archived: "보관중",
  };
  return labels[status] ?? status;
}

export default async function ImportMenuContentPage({ params, searchParams }: PageProps) {
  const [{ menuId }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/sign-in?next=${encodeURIComponent(`/mypage/menus/${menuId}/import`)}`);
  }

  const [{ data: targetMenuSite }, { data: ownedMenuSites }] = await Promise.all([
    supabase
      .from("menu_sites")
      .select("id, user_id, name, template_key, status, settings")
      .eq("id", menuId)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("menu_sites")
      .select("id, name, template_key, status, updated_at, settings")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
  ]);

  if (!targetMenuSite) {
    redirect("/mypage?error=menu-import-not-allowed");
  }

  const sourceMenuSites = (ownedMenuSites ?? []).filter((menuSite) => menuSite.id !== menuId && menuSite.status !== "archived");
  const canImport = canImportIntoMenuCatalogTarget(targetMenuSite.status);
  const error = getFirstSearchParam(resolvedSearchParams.error);
  const message = getFirstSearchParam(resolvedSearchParams.message);
  const action = importMenuSiteContentAction.bind(null, menuId);
  const disconnectAction = disconnectMenuSiteContentAction.bind(null, menuId);
  const { data: activeLink } = await (supabase as unknown as UntypedContentLinkClient)
    .from("menu_site_content_links")
    .select("source_menu_site_id, target_menu_site_id, mode, status, created_at")
    .eq("target_menu_site_id", menuId)
    .eq("status", "active")
    .maybeSingle();
  const linkedSource = activeLink
    ? (ownedMenuSites ?? []).find((menuSite) => menuSite.id === activeLink.source_menu_site_id) ?? null
    : null;

  return (
    <>
      <OfficialSiteNavbar />
      <main className="site-management-scope site-gutter site-page-spacing-compact min-h-screen bg-white text-zinc-950">
        <ActionFeedbackToast message={message} tone="success" eventKey={{ message }} />
        <ActionFeedbackToast message={error} tone="error" />
        <div className="mx-auto w-full max-w-5xl">
          <SitePageHeader title="기존 메뉴판에서 가져오기" align="start" descriptionPurpose="content"
            description="다른 메뉴판의 페이지·카테고리·메뉴를 가져옵니다. 연결 모드를 선택하면 메뉴 내용은 함께 관리하고 화면 배치는 각각 구성할 수 있습니다."
            breadcrumbs={[{ label: "마이페이지", href: "/mypage" }, { label: "내 메뉴판", href: "/mypage?tab=menus" }, { label: "메뉴판 편집", href: `/mypage/menus/${menuId}/edit` }, { label: "기존 메뉴판에서 가져오기" }]}
            actions={<Link href={`/mypage/menus/${menuId}/edit`} className="site-button site-button-outline">편집 화면으로 돌아가기</Link>} />

          {error ? (
            <div className="site-notice site-notice-error mb-6 p-5">
              {error}
            </div>
          ) : null}

          <section className="site-card mb-6 p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
              <div>
                <p className="text-support font-medium text-zinc-400">가져올 대상</p>
                <h2 className="type-subsection-title mt-2">{targetMenuSite.name}</h2>
                <p className="mt-2 text-copy font-semibold text-zinc-500">
                  {getMenuDesignDisplayName(targetMenuSite.template_key, null, targetMenuSite.settings)} · {getStatusLabel(targetMenuSite.status)}
                </p>
              </div>
              <Badge>
                {canImport ? "가져오기 가능" : "작성중 메뉴판만 가능"}
              </Badge>
            </div>
            {!canImport ? (
              <p className="site-notice site-notice-warning mt-5 p-4 text-copy font-semibold leading-6">
                공개 중인 메뉴판을 자동으로 덮어쓰지 않습니다. 새 작성중 메뉴판을 만든 뒤 이 기능을 이용해 주세요.
              </p>
            ) : null}
          </section>

          <div className="mb-6 grid gap-5 md:grid-cols-2">
            <section className="site-section p-7">
              <h2 className="type-content-title">연결 시 함께 변경</h2>
              <ul className="mt-5 space-y-3 text-copy font-semibold text-zinc-600">
                {MENU_CATALOG_LINKED_SHARED_FIELDS.map((field) => <li key={field}><Check size={16} className="inline-block" aria-hidden="true" /> {field}</li>)}
              </ul>
            </section>
            <section className="site-section p-7">
              <h2 className="type-content-title">메뉴판별로 개별 관리</h2>
              <ul className="mt-5 space-y-3 text-copy font-semibold text-zinc-600">
                {MENU_CATALOG_MENU_SPECIFIC_FIELDS.map((field) => <li key={field}>• {field}</li>)}
              </ul>
            </section>
          </div>

          {activeLink ? (
            <section className="site-notice site-notice-success p-5 sm:p-7">
              <p className="text-copy font-medium text-emerald-700">연결된 공통 메뉴</p>
              <h2 className="type-subsection-title mt-2 text-emerald-950">{linkedSource?.name ?? "원본 메뉴판"}</h2>
              <p className="mt-3 break-keep text-copy font-semibold leading-6 text-emerald-900">
                카테고리명과 메뉴명·설명·가격·이미지·배지·품절·번역이 연결되어 있습니다. 페이지 배치와 디자인은 현재 메뉴판에서 별도로 관리합니다.
              </p>
              <p className="mt-2 break-keep text-support font-semibold leading-5 text-emerald-800">
                연결된 메뉴판에서 공통 정보를 편집할 수 있는 직원은 다른 연결 메뉴판의 같은 정보에도 영향을 줄 수 있습니다. 메뉴 추가·삭제는 메뉴판마다 별도입니다.
              </p>
              <form action={disconnectAction} className="mt-6 rounded-none bg-white p-5">
                <label className="block text-copy font-medium text-zinc-800">
                  연결을 끊으려면 <span className="rounded bg-zinc-100 px-2 py-1">{MENU_CATALOG_DISCONNECT_CONFIRMATION}</span> 입력
                  <input
                    type="text"
                    name="confirmation"
                    required
                    autoComplete="off"
                    className="site-field mt-3 block w-full border-zinc-200 px-4 py-3"
                  />
                </label>
                <PendingSubmitButton
                  pendingLabel="연결을 해제하는 중..."
                  className="site-button site-button-outline mt-4"
                >
                  연결 해제
                </PendingSubmitButton>
              </form>
            </section>
          ) : sourceMenuSites.length === 0 ? (
            <section className="site-section p-8 text-center">
              <h2 className="type-subsection-title">가져올 다른 메뉴판이 없습니다</h2>
              <p className="mt-3 text-copy font-semibold text-zinc-500">같은 계정에 메뉴판이 두 개 이상 있을 때 사용할 수 있습니다.</p>
              <Link href="/templates" className="site-button site-button-primary mt-6 inline-flex">
                새 메뉴판 만들기
              </Link>
            </section>
          ) : (
            <form action={action} className={`space-y-6 ${canImport ? "" : "pointer-events-none opacity-50"}`}>
              <section className="site-card p-5 sm:p-7">
                <fieldset>
                  <legend className="type-subsection-title">1. 원본 메뉴판 선택</legend>
                  <div className="mt-5 grid gap-3 md:grid-cols-2">
                    {sourceMenuSites.map((menuSite, index) => (
                      <label key={menuSite.id} className="flex cursor-pointer items-start gap-3 rounded-none border border-zinc-200 p-5 transition hover:border-zinc-400">
                        <input type="radio" name="sourceMenuSiteId" value={menuSite.id} required defaultChecked={index === 0} className="mt-1 size-4 accent-zinc-950" />
                        <span>
                          <span className="block text-copy font-medium">{menuSite.name}</span>
                          <span className="mt-1 block text-support font-semibold text-zinc-500">
                            {getMenuDesignDisplayName(menuSite.template_key, null, menuSite.settings)} · {getStatusLabel(menuSite.status)}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </section>

              <section className="site-card p-5 sm:p-7">
                <fieldset>
                  <legend className="type-subsection-title">2. 연결 방식 선택</legend>
                  <div className="mt-5 grid gap-3 md:grid-cols-2">
                    {MENU_CATALOG_IMPORT_MODES.map((mode, index) => (
                      <label key={mode} className="flex cursor-pointer items-start gap-3 rounded-none border border-zinc-200 p-5 transition hover:border-zinc-400">
                        <input type="radio" name="mode" value={mode} required defaultChecked={index === 0} className="mt-1 size-4 accent-zinc-950" />
                        <span>
                          <span className="block text-copy font-medium">{getMenuCatalogImportModeLabel(mode)}</span>
                          <span className="mt-2 block break-keep text-copy leading-6 text-zinc-500">{getMenuCatalogImportModeDescription(mode)}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </section>

              <section className="rounded-none bg-amber-50 p-7">
                <h2 className="type-content-title text-amber-950">3. 대상 내용 교체 확인</h2>
                <p className="mt-3 break-keep text-copy font-semibold leading-6 text-amber-900">
                  대상 메뉴판의 현재 페이지·카테고리·메뉴·타임세일·위젯은 제거되고 원본 메뉴 내용으로 교체됩니다. 원본 메뉴판은 삭제하거나 변경하지 않습니다.
                </p>
                <label className="mt-5 block text-copy font-medium text-amber-950">
                  계속하려면 <span className="rounded bg-white px-2 py-1">{MENU_CATALOG_CONFIRMATION}</span> 입력
                  <input
                    type="text"
                    name="confirmation"
                    required
                    autoComplete="off"
                    className="site-field mt-3 block w-full border-amber-300 px-4 py-3"
                  />
                </label>
              </section>

              <div className="flex justify-end">
                <PendingSubmitButton
                  pendingLabel="메뉴를 가져오는 중..."
                  disabled={!canImport}
                  className="site-button site-button-primary"
                >
                  메뉴 가져오기
                </PendingSubmitButton>
              </div>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
