import type { OrderCallEntryConfig } from "@/components/public-menu/order-call/types";
import type { PublicMenuTemplateProps } from "@/components/menu-templates/types";
import { buildMenuPreviewOrderCatalog } from "./menu-preview-experience";
import { getCustomCopy } from "./menu-custom-translations";
import { translateMenuText } from "./menu-ui-copy";
import { isAubeTableTemplate } from "./aube-table";
import { getPreviewStaffCallItems } from "./staff-call-preview";
import type { MenuOrderCustomization } from "./menu-order-customization";

export function buildInteractivePreviewConfig(
  data: Pick<
    PublicMenuTemplateProps,
    | "locale"
    | "menuSite"
    | "items"
    | "categories"
    | "priceOptions"
    | "timeSales"
    | "initialNowMs"
  >,
  callEnabled: boolean,
  orderEnabled: boolean,
  customizationByItem?: ReadonlyMap<string, MenuOrderCustomization>,
): OrderCallEntryConfig | undefined {
  if (!callEnabled && !orderEnabled) return undefined;
  const catalog = buildMenuPreviewOrderCatalog(
    data.items,
    data.categories,
    data.priceOptions,
    data.timeSales,
    data.initialNowMs,
    customizationByItem,
    data.locale,
  );
  return {
    mode: "active",
    callEnabled,
    orderEnabled,
    hasValidTableSession: true,
    orderingOpen: orderEnabled,
    languageSlotEnabled: true,
    tableLabel: "Table 1",
    storeName: data.menuSite.restaurant_name || data.menuSite.name,
    menuSiteId: data.menuSite.id,
    cartScope: "preview",
    orderCatalog: catalog.map(item => {
      const customization = customizationByItem?.get(item.id);
      return {
        ...item,
        ...(customization ? { customization } : {}),
        optionGroups: item.optionGroups.map(group => ({ ...group, name: translateMenuText(group.name, data.locale) })),
      };
    }),
    checkoutModes: ["postpay", "prepay"],
    optionCopy: getCustomCopy(data.menuSite.settings, ["option", "priceColumn"], data.locale),
    previewOnly: true,
    callItems: getPreviewStaffCallItems(isAubeTableTemplate(data.menuSite.template_key) ? "dining" : "basic").map(item => ({ ...item, label: translateMenuText(item.label, data.locale) })),
  };
}
