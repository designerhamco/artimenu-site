"use client";
import MenuCartCountBadge from "./MenuCartCountBadge";
import { useMenuText } from "@/components/menu-templates/shared/MenuLocaleScope";

import { CreditCard, ShoppingBag } from "lucide-react";
import { StaffCallIcon } from "./MenuActionIcons";
import { type CSSProperties, type ReactNode, useCallback, useEffect, useState } from "react";

import MenuLanguageSwitcher from "@/components/menu-templates/shared/MenuLanguageSwitcher";
import ScriptAwareText from "@/components/menu-templates/shared/ScriptAwareText";
import { isAubeTableTemplate } from "@/lib/aube-table";
import type { SupportedLocale } from "@/lib/locales";
import type { TemplateKey } from "@/lib/templates";

import type { OrderCallEntryConfig } from "./types";
import { getOrderCallEntryVisibility, hasPrepayCheckout, LOCKED_ORDER_CALL_ENTRY_CONFIG } from "./types";
import PostpayOrderCartDrawer from "./PostpayOrderCartDrawer";
import { MenuOrderActionsProvider } from "./MenuOrderAddButton";
import StaffCallDialog from "./StaffCallDialog";
import { usesOnePageProportionPolicy } from "@/lib/one-page-proportion-policy";
import { OnePageCallProvider } from "@/components/menu-templates/one-page/OnePageCallControls";

type OrderCallEntryLayerProps = {
  templateKey: TemplateKey;
  config?: OrderCallEntryConfig;
  currentLocale: SupportedLocale;
  enabledLocales: SupportedLocale[];
  typographyStyle?: CSSProperties;
  children: ReactNode;
  pagePresentation?: "one" | "multi";
};

export default function OrderCallEntryLayer({
  templateKey,
  config = LOCKED_ORDER_CALL_ENTRY_CONFIG,
  currentLocale,
  enabledLocales,
  typographyStyle,
  children,
  pagePresentation,
}: OrderCallEntryLayerProps) {
  const t = useMenuText();
  const visibility = getOrderCallEntryVisibility(config);
  const [cartOpen, setCartOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const [selectedMenuItemId, setSelectedMenuItemId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState("");
  const [cartCount, setCartCount] = useState(() => Math.max(0, Math.floor(config.cartCount ?? 0)));
  const openMenuItem = useCallback((itemId: string) => {
    setSelectedMenuItemId(itemId);
    setCartOpen(true);
  }, []);
  const openCart = useCallback(() => {
    setSelectedMenuItemId(null);
    setCartOpen(true);
  }, []);
  const handleItemAdded = useCallback((itemName: string) => {
    setCartOpen(false);
    setSelectedMenuItemId(null);
    setToastMessage(t("{0} 장바구니에 담았어요.", itemName));
  }, [t]);

  useEffect(() => {
    if (!toastMessage) return;
    const timeout = window.setTimeout(() => setToastMessage(""), 2400);
    return () => window.clearTimeout(timeout);
  }, [toastMessage]);

  if (usesOnePageProportionPolicy(templateKey, pagePresentation)) {
    const enabled = visibility.showCall && Boolean(config.menuSiteId);
    return <OnePageCallProvider value={{ enabled, tableLabel: config.tableLabel ?? "", openCall: () => setCallOpen(true) }}>
      {children}
      {enabled ? <StaffCallDialog open={callOpen} onClose={() => setCallOpen(false)}
        menuSiteId={config.menuSiteId!} tableLabel={config.tableLabel}
        previewOnly={config.previewOnly ?? false} callItems={config.callItems} callCopy={config.callCopy} /> : null}
    </OnePageCallProvider>;
  }

  if (!visibility.showHeader) {
    return <>{children}</>;
  }

  const usesAubeCallPresentation = isAubeTableTemplate(templateKey);
  const showLanguage = visibility.showLanguage && (usesAubeCallPresentation || new Set(enabledLocales).size > 1);
  const canOpenCart = config.mode === "active"
    && Boolean(config.menuSiteId && config.cartScope && config.orderCatalog);
  const canOpenCall = visibility.showCall
    && config.mode === "active"
    && Boolean(config.menuSiteId);
  const prepayEnabled = hasPrepayCheckout(config);
  const shellTypographyStyle = usesAubeCallPresentation
    ? {
        ...typographyStyle,
        fontFamily: "var(--menu-role-supporting-font-ko, var(--menu-font-ko)), system-ui, sans-serif",
      }
    : undefined;
  const renderShellText = (text: string) => usesAubeCallPresentation ? <ScriptAwareText text={text} /> : text;

  return (
    <MenuOrderActionsProvider catalog={config.orderCatalog ?? []} onOpenItem={openMenuItem}>
      <div
        className={usesAubeCallPresentation ? "menu-typography cafe-a-typography" : undefined}
        style={shellTypographyStyle}
        data-public-menu-entry-layer=""
        data-order-call-mode={config.mode}
      >
        <header
          className={`sticky top-0 z-[900] grid min-h-14 items-center gap-2 border-b border-zinc-200 bg-white px-3 pb-2 pt-[max(8px,env(safe-area-inset-top))] text-zinc-950 shadow-none md:hidden ${
            usesAubeCallPresentation ? "grid-cols-[44px_minmax(0,1fr)_44px]" : "grid-cols-[44px_minmax(0,1fr)_auto]"
          }`}
          data-public-menu-mobile-header=""
        >
        <div className="flex min-w-0 items-center justify-start" data-public-menu-header-language="">
          {showLanguage ? (
            <MenuLanguageSwitcher
              currentLocale={currentLocale}
              enabledLocales={enabledLocales}
              compact
              triggerVariant={usesAubeCallPresentation ? "aube" : "default"}
              menuAlign={usesAubeCallPresentation ? "left" : "right"}
            />
          ) : null}
        </div>

        <div className="min-w-0 text-center" data-public-menu-header-context="">
          {!usesAubeCallPresentation && config.storeName ? <p className="truncate text-[13px] font-black leading-tight">{config.storeName}</p> : null}
          {visibility.showTableLabel ? (
            <p className={`truncate leading-tight ${usesAubeCallPresentation ? "text-[12px] font-medium tracking-[0.08em] text-zinc-700" : "mt-0.5 text-[11px] font-bold text-zinc-500"}`}>
              {renderShellText(config.tableLabel ?? "")}
            </p>
          ) : null}
        </div>

        <div className="flex min-w-0 items-center justify-end gap-1.5" data-public-menu-header-actions="">
          {visibility.showCall ? (
            <button
              type="button"
              className={usesAubeCallPresentation
                ? "flex h-10 w-10 items-center justify-end border-0 bg-transparent p-0 text-zinc-800 shadow-none transition-colors hover:text-[#c5a165] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c5a165]"
                : "flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-800 shadow-sm"}
              aria-label={t("직원 호출")}
              disabled={!canOpenCall}
              onClick={() => setCallOpen(true)}
            >
              <StaffCallIcon className={usesAubeCallPresentation ? "h-5 w-5" : "h-4.5 w-4.5"} strokeWidth={usesAubeCallPresentation ? 1.6 : 2} aria-hidden="true" />
            </button>
          ) : null}
          {visibility.showCart ? (
            <button
              type="button"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-zinc-300 bg-white text-zinc-800 shadow-sm"
              aria-label={t("장바구니{0}", cartCount > 0 ? ` ${cartCount}개` : "")}
              disabled={!canOpenCart}
              onClick={openCart}
            >
              <ShoppingBag className="h-4.5 w-4.5" aria-hidden="true" />
              {prepayEnabled ? (
                <span
                  className="absolute -bottom-1 -left-1 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-white bg-zinc-950 text-white"
                  data-public-menu-prepay-enabled=""
                  title={t("모바일 결제 가능")}
                >
                  <CreditCard className="h-2.5 w-2.5" aria-hidden="true" />
                </span>
              ) : null}
              {cartCount > 0 ? (
                <MenuCartCountBadge className="absolute -right-1 -top-1" count={cartCount} />
              ) : null}
            </button>
          ) : null}
        </div>
        </header>
        {children}
        {canOpenCall && usesAubeCallPresentation ? (
          <button
            type="button"
            className="fixed bottom-[max(26px,env(safe-area-inset-bottom))] right-[max(24px,env(safe-area-inset-right))] z-[1100] hidden h-15 w-15 items-center justify-center rounded-full bg-[#c5a165] text-white shadow-none transition-transform duration-300 ease-out hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c5a165] active:translate-y-0 md:flex md:h-16 md:w-16"
            aria-label={t("스마트호출 열기")}
            data-smart-call-quick-button=""
            onClick={() => setCallOpen(true)}
          >
            <StaffCallIcon className="h-5 w-5 sm:h-5.5 sm:w-5.5" strokeWidth={1.65} aria-hidden="true" />
          </button>
        ) : null}
        {canOpenCart ? (
          <PostpayOrderCartDrawer
          optionCopy={config.optionCopy}
          channel={config.channel}
          orderExpiresAt={config.orderExpiresAt}
          customerPhone={config.customerPhone}
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          menuSiteId={config.menuSiteId!}
          cartScope={config.cartScope!}
          catalog={config.orderCatalog!}
          tableLabel={config.tableLabel}
          checkoutMode={config.checkoutMode ?? "postpay"}
          checkoutModes={config.checkoutModes}
          prepayReady={config.prepayReady}
          prepayResult={config.prepayResult}
          onOpen={() => setCartOpen(true)}
          previewOnly={config.previewOnly ?? false}
          selectedMenuItemId={selectedMenuItemId}
          onCountChange={setCartCount}
          onItemAdded={handleItemAdded}
          />
        ) : null}
        {canOpenCall ? (
          <StaffCallDialog
          open={callOpen}
          onClose={() => setCallOpen(false)}
          menuSiteId={config.menuSiteId!}
          tableLabel={config.tableLabel}
          previewOnly={config.previewOnly ?? false}
          callItems={config.callItems} callCopy={config.callCopy}
          presentation={usesAubeCallPresentation ? "aube" : "default"}
          />
        ) : null}
        {toastMessage ? (
          <div
            className="fixed bottom-[max(20px,env(safe-area-inset-bottom))] left-1/2 z-[1300] flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-zinc-950 px-4 py-3 text-xs font-bold text-white shadow-xl md:hidden"
            role="status"
          >
            {renderShellText(toastMessage)}
          </div>
        ) : null}
      </div>
    </MenuOrderActionsProvider>
  );
}
