import { isDisplayMenuTemplate } from "@/lib/display-template-keys";
import { isPrepayReadyForSite } from "@/lib/server/order-prepay-checkout-service";
import { readPrepayReturn } from "@/lib/order-prepay-checkout";
import { usesCustomerMenuPresentation } from "@/lib/menu-customer-presentation";
import { getAllowedCheckoutModes } from "@/lib/menu-order-settings";
import { accessAllowsTierFeature } from "@/lib/service-tiers";
import { readMenuOrderSettings } from "@/lib/menu-order-settings";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";

import MenuPageRenderer from "@/components/menu/MenuPageRenderer";
import {
  buildPublicOrderCallEntryConfig,
  getPublicOrderCallCapabilityState,
} from "@/components/public-menu/order-call/types";
import { isCallRuntimeEnabledForSite } from "@/lib/call-runtime";
import { DEFAULT_LOCALE, normalizeLocale, type SupportedLocale } from "@/lib/locales";
import { getCustomCopy } from "@/lib/menu-custom-translations";
import { getPublicMenuDataBySlug, type MenuPageData } from "@/lib/menu-page-data";
import { getNextPriceChangeDelayMs } from "@/lib/order-price-change";
import { isPostpayOrderRuntimeEnabledForSite } from "@/lib/postpay-order-runtime";
import { listStaffCallItems } from "@/lib/server/call-item-service";
import {
  createPostpayCartScope,
  getPostpayOrderCatalog,
} from "@/lib/server/postpay-order-catalog-service";
import { readMenu } from "@/lib/server/menu-read-retry";
import { getMenuSiteAccessStateBySlug, type MenuSiteAccessState } from "@/lib/server/menu-site-access-service";
import { resolveTableVisitSession } from "@/lib/server/table-visit-session-service";
import { TABLE_VISIT_SESSION_COOKIE } from "@/lib/table-qr-session-tokens";
import { sortMenuPages } from "@/types/menu";

import PublicMenuRetry from "./PublicMenuRetry";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ lang?: string | string[]; page?: string | string[]; mode?: string | string[] }>;
};

// 제목과 화면이 같은 메뉴판을 두 번 읽지 않게 한 번의 요청 안에서 나눠 쓴다.
const readAccessState = cache((slug: string) => readMenu(() => getMenuSiteAccessStateBySlug(slug)));
const readPublicMenu = cache((slug: string, locale: SupportedLocale) => readMenu(() => getPublicMenuDataBySlug(slug, { locale })));
const UNREAD_METADATA: Metadata = { title: "메뉴판 | ArtiMenu", robots: { index: false, follow: false } };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const access = await readAccessState(slug);
  if (access.failed) return UNREAD_METADATA;
  const accessState = access.value;

  if (!accessState?.canViewPublic) {
    const isActiveDraft = accessState?.entitlementStatus === "active" && accessState.menuSiteStatus === "draft";

    return {
      title: isActiveDraft ? "아직 공개되지 않은 메뉴판 | ArtiMenu" : "비공개 메뉴판 | ArtiMenu",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const menu = await readPublicMenu(slug, DEFAULT_LOCALE);
  if (menu.failed) return UNREAD_METADATA;
  const data = menu.value;

  if (!data) {
    return {
      title: "공개되지 않은 메뉴판 | ArtiMenu",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const title = `${data.menuSite.business_name || data.menuSite.name} 메뉴판`;
  const description = data.menuSite.description || `${data.menuSite.name}의 ArtiMenu 디지털 메뉴판입니다.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: data.menuSite.cover_image_url ? [data.menuSite.cover_image_url] : undefined,
    },
  };
}

function getSearchParamValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function getDisplayPageIndex(value: string | string[] | undefined) {
  const pageValue = getSearchParamValue(value);
  if (!pageValue) return null;

  const pageIndex = Number.parseInt(pageValue, 10);
  return Number.isFinite(pageIndex) && pageIndex >= 1 ? pageIndex - 1 : null;
}

function getDisplayInitialPageId(data: MenuPageData, requestedPageIndex: number | null) {
  if (!isDisplayMenuTemplate(data.menuSite.template_key) || requestedPageIndex === null) return null;

  return sortMenuPages(data.pages.filter((page) => page.visible))[requestedPageIndex]?.id ?? null;
}

function getUnavailableCopy(accessState: MenuSiteAccessState) {
  if (accessState.entitlementStatus === "active" && accessState.menuSiteStatus === "draft") {
    return {
      eyebrow: "공개 준비 중",
      title: "이 메뉴판은 아직 공개되지 않았습니다.",
      message: "매장 관리자가 공개 상태로 전환하면 메뉴판을 볼 수 있습니다.",
    };
  }

  return {
    eyebrow: "공개 중지됨",
    title: "이 메뉴판은 현재 비공개 상태입니다.",
    message: "서비스 이용 기간이 종료되었거나 결제 확인이 필요해 공개가 중지되었습니다. 관리자는 마이페이지에서 재구독 또는 결제 정상화로 복구할 수 있습니다.",
  };
}

function PublicMenuUnavailable({ accessState }: { accessState: MenuSiteAccessState }) {
  const copy = getUnavailableCopy(accessState);

  return (
    <main className="site-gutter min-h-screen bg-stone-50 py-16 text-zinc-900">
      <section className="mx-auto flex min-h-[70vh] max-w-xl flex-col justify-center">
        <p className="text-sm font-semibold text-amber-700">{copy.eyebrow}</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-normal">{copy.title}</h1>
        <p className="mt-4 text-base leading-7 text-zinc-600">{copy.message}</p>
      </section>
    </main>
  );
}

export default async function PublicMenuPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const access = await readAccessState(slug);
  if (access.failed) return <PublicMenuRetry />;
  const accessState = access.value;

  if (!accessState) {
    notFound();
  }

  if (!accessState.canViewPublic) {
    return <PublicMenuUnavailable accessState={accessState} />;
  }

  const query = searchParams ? await searchParams : {};
  const locale = normalizeLocale(getSearchParamValue(query.lang));
  const requestedPageIndex = getDisplayPageIndex(query.page);
  const menu = await readPublicMenu(slug, locale);
  if (menu.failed) return <PublicMenuRetry />;
  const data = menu.value;

  if (!data) {
    notFound();
  }

  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const visit = await readMenu(() => resolveTableVisitSession({
    expectedMenuSiteId: data.menuSite.id,
    sessionToken: cookieStore.get(TABLE_VISIT_SESSION_COOKIE)?.value,
    userAgent: headerStore.get("user-agent"),
  }));
  if (visit.failed) return <PublicMenuRetry />;
  const tableSession = visit.value;
  const storeName = data.menuSite.restaurant_name || data.menuSite.business_name || data.menuSite.name;
  const capabilityState = getPublicOrderCallCapabilityState({
    templateKey: data.menuSite.template_key,
    settings: data.menuSite.settings,
    planType: accessState.planType,
    hasValidTableSession: Boolean(tableSession),
    // 이용 범위: 주문은 ③, 호출은 ②부터 (2026-12-10).
    postpayOrderRuntimeEnabled: isPostpayOrderRuntimeEnabledForSite(data.menuSite.id) && accessAllowsTierFeature(accessState, "orders"),
    callRuntimeEnabled: isCallRuntimeEnabledForSite(data.menuSite.id) && accessAllowsTierFeature(accessState, "calls"),
  });
  const orderCall = await readMenu(() => Promise.all([
    capabilityState.orderEnabled ? getPostpayOrderCatalog(data.menuSite.id,data) : [],
    capabilityState.callEnabled
      ? listStaffCallItems({ menuSiteId: data.menuSite.id })
      : [],
  ]));
  if (orderCall.failed) return <PublicMenuRetry />;
  const [orderCatalog, callItems] = orderCall.value;
  const orderCallConfig = buildPublicOrderCallEntryConfig({
    capabilityState,
    menuSiteId: data.menuSite.id,
    storeName,
    tableSession,
    cartScope: tableSession ? createPostpayCartScope(tableSession.id) : undefined,
    orderCatalog,
    callItems,
  });

  const customerMode = tableSession ? tableSession.channel !== "terminal" : usesCustomerMenuPresentation(getSearchParamValue(query.mode), data.menuSite.template_key);
  if (orderCallConfig) {
    orderCallConfig.priceChangesInMs = getNextPriceChangeDelayMs(data.timeSales, data.nextTimeSaleStartAt, data.initialNowMs);
    orderCallConfig.optionCopy = {
      // Price options (글라스 / 보틀) have their own translation rows; the order history knows only the stored name.
      ...Object.fromEntries(orderCatalog.flatMap((item) => item.optionGroups.flatMap((group) => group.values.flatMap((value) => value.sourceName ? [[value.sourceName, value.name]] : [])))),
      ...getCustomCopy(data.menuSite.settings, ["option", "priceColumn"], data.locale),
    };
    orderCallConfig.callCopy = getCustomCopy(data.menuSite.settings, ["callItem"], data.locale);
    const preferences = readMenuOrderSettings(data.menuSite.settings);
    const allowed = getAllowedCheckoutModes(preferences, orderCallConfig.channel ?? "customer");
    // 선결제는 손님 휴대폰(QR)에서, 스위치가 켜지고 확인된 토스 키가 있을 때만 연다 (2026-12-14, 시안 CustPrepay).
    const prepayReady = allowed.prepayVisible && (orderCallConfig.channel ?? "customer") === "customer" && await isPrepayReadyForSite(data.menuSite.id);
    orderCallConfig.checkoutModes = [...(allowed.postpay ? ["postpay" as const] : []), ...(prepayReady ? ["prepay" as const] : [])];
    orderCallConfig.prepayReady = prepayReady;
    orderCallConfig.prepayResult = readPrepayReturn(key => getSearchParamValue((query as Record<string, string | string[] | undefined>)[key]));
    orderCallConfig.orderEnabled = orderCallConfig.orderEnabled && (allowed.postpay || prepayReady);
    orderCallConfig.orderingOpen = orderCallConfig.orderEnabled;
    orderCallConfig.customerPhone = orderCallConfig.channel === "terminal" ? preferences.terminalPhone : preferences.customerPhone;
  }
  return (
    <MenuPageRenderer
      mode="public"
      previewDevice={customerMode ? "mobile" : undefined}
      initialPreviewPageId={getDisplayInitialPageId(data, requestedPageIndex)}
      orderCallConfig={orderCallConfig}
      {...data}
    />
  );
}
