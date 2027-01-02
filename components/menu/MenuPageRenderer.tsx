import { isDisplayMenuTemplate } from "@/lib/display-template-keys";
import DefaultDesignScope from "@/components/menu-templates/defaults/DefaultDesignScope";
import defaultDesignStyles from "@/components/menu-templates/defaults/DefaultDesignPreview.module.css";
import { getDefaultDesignReview, getDesignerAlbumLayout } from "@/lib/menu-design-policy";
import MenuAppearanceScope from "@/components/menu-templates/shared/MenuAppearanceScope";
import { resolveMenuAppearance } from "@/lib/menu-appearance";
import { getTemplateCapabilities } from "@/lib/template-capabilities";
import { isAubeTableTemplate } from "@/lib/aube-table";
import MenuAdvertisementPopup from "@/components/public-menu/MenuAdvertisementPopup";
import { readMenuPopupSettings } from "@/lib/menu-popup";
import MenuLocaleScope from "@/components/menu-templates/shared/MenuLocaleScope";
import MenuFullscreenButton, { MenuFullscreenScope } from "@/components/menu-templates/shared/MenuFullscreenButton";
import MenuTemplateRenderer from "@/components/menu-templates/MenuTemplateRenderer";
import type { OrderCallEntryConfig } from "@/components/public-menu/order-call/types";
import { toCustomerMenuSite } from "@/lib/customer-menu-site";
import type { MenuPageData } from "@/lib/menu-page-data";
import type { MenuPreviewDevice } from "@/lib/menu-preview-devices";

type MenuPageRendererProps = MenuPageData & {
  mode: "public" | "preview";
  initialPreviewPageId?: string | null;
  pagePresentation?: "one" | "multi";
  orderCallConfig?: OrderCallEntryConfig;
  previewDevice?: MenuPreviewDevice;
};

export default function MenuPageRenderer({ mode, ...source }: MenuPageRendererProps) {
  // Customer screens get only the settings they draw with.
  const data = { ...source, menuSite: toCustomerMenuSite(source.menuSite) };
  const popup = readMenuPopupSettings(data.menuSite.settings);
  const basic = getTemplateCapabilities(data.menuSite.template_key).menuCover.coverMode === "section";
  const supportsShapes = basic || isAubeTableTemplate(data.menuSite.template_key);
  const settings = data.menuSite.settings as Record<string, unknown> | null;
  const design = getDefaultDesignReview(typeof settings?.menu_design_id === "string" ? settings.menu_design_id : undefined, data.menuSite.template_key ?? "");
  const appearance = resolveMenuAppearance(data.menuSite.page_settings, data.menuSite.template_key, design?.id);
  // Display owns manual page selection; a locale update must retain that instance.
  const rendererKey = isDisplayMenuTemplate(data.menuSite.template_key)
    ? "display-viewer"
    : data.initialPreviewPageId ?? "default-preview-page";
  // Only the real public menu on a store screen gets the 전체 화면 button; QR customer views pass previewDevice "mobile".
  const fullscreen = mode === "public" && !data.previewDevice;
  const menu = <MenuFullscreenScope enabled={fullscreen}><MenuLocaleScope locale={data.locale}><MenuAppearanceScope pageSettings={data.menuSite.page_settings} templateKey={data.menuSite.template_key} designId={design?.id} pagePresentation={data.pagePresentation}><MenuTemplateRenderer key={rendererKey} mode={mode} {...data} />{/* Basic · Dining: one large button floating at the top centre; Display keeps it in its own bottom controls. */}{!isDisplayMenuTemplate(data.menuSite.template_key) ? <MenuFullscreenButton variant="floating" /> : null}{!isDisplayMenuTemplate(data.menuSite.template_key) && popup.enabled && popup.images.length > 0 ? <MenuAdvertisementPopup settings={popup} imageRadius={supportsShapes ? appearance.imageRadii.advertisement : undefined} /> : null}</MenuAppearanceScope></MenuLocaleScope></MenuFullscreenScope>;
  const layout = design ?? getDesignerAlbumLayout(data.menuSite.template_key);
  return layout ? <DefaultDesignScope layout={layout.layout} itemLayout={layout.itemLayout}><div className={defaultDesignStyles.surface} data-default-design={layout.id} data-menu-item-layout={layout.itemLayout}>{menu}</div></DefaultDesignScope> : menu;
}
