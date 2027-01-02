"use client";
import { isDisplayMenuTemplate } from "@/lib/display-template-keys";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { useDefaultAlbum, useDefaultDesignLayout } from "../defaults/DefaultDesignScope";
import { getTemplateCapabilities } from "@/lib/template-capabilities";
import { isAubeTableTemplate } from "@/lib/aube-table";
import { menuAppearanceStyle, resolveMenuAppearance } from "@/lib/menu-appearance";
import { getColorChannels, getMenuDesignBackgrounds } from "@/lib/template-background-colors";
import { getDiningPageNavInk, getSidebarAutoInk } from "@/lib/menu-interaction-theme";
import { getTypographyTitleColorOverrides } from "@/lib/template-typography-presets";
import { mergePreviewChipColors, readPreviewChipColors, resolvePreviewChipColors } from "@/lib/menu-preview-chip-colors";
import { getDefaultRepresentativeAlignment, menuSurfaceRecord, readMenuSurfaceSettings } from "@/lib/menu-design-surfaces";
import { MENU_TEXT_COLOR_GROUPS, resolvedMenuTextColors } from "@/lib/menu-text-colors";
import { useRegularPriceColors } from "./useRegularPriceColors";
import { menuDecorationScopeProps, readMenuDecorations, supportsMenuDecorations } from "@/lib/menu-decorations";
import { MenuDecorationContext } from "./MenuDecorationContext";
import styles from "./MenuAppearanceScope.module.css";
export default function MenuAppearanceScope({ pageSettings, templateKey, designId, pagePresentation, children }: { pageSettings: unknown; templateKey: string; designId?: string; pagePresentation?: "one" | "multi"; children: ReactNode }) {
  const album = useDefaultAlbum(), basic = getTemplateCapabilities(templateKey).menuCover.coverMode === "section";
  const defaultLayout = useDefaultDesignLayout();
  const decorations = supportsMenuDecorations(templateKey, pagePresentation) ? readMenuDecorations(pageSettings) : {};
  const decorationProps = menuDecorationScopeProps(decorations, templateKey, Boolean(defaultLayout), album);
  const squareRepresentative = basic && (templateKey === "restaurant_onue_a" || defaultLayout === "basic-upper-left");
  const supportsShapes = basic || isAubeTableTemplate(templateKey);
  const supportsCorners = supportsShapes || isDisplayMenuTemplate(templateKey);
  const scopeRef = useRef<HTMLDivElement>(null);
  const textColors = resolvedMenuTextColors(pageSettings, isAubeTableTemplate(templateKey));
  useRegularPriceColors(scopeRef, JSON.stringify(pageSettings), basic);
  const textColorStyle = Object.fromEntries(MENU_TEXT_COLOR_GROUPS.filter(group => textColors[group]).map(group => [`--menu-text-${group}`, textColors[group]]));
  const appearance = resolveMenuAppearance(pageSettings, templateKey, designId);
  const surfaces = readMenuSurfaceSettings(pageSettings);
  const alignment = basic ? surfaces.representativeAlignment ?? getDefaultRepresentativeAlignment(templateKey, { menu_design_id: designId }) : undefined;
  const design = menuSurfaceRecord(menuSurfaceRecord(pageSettings).design);
  const previewChipColors = resolvePreviewChipColors(mergePreviewChipColors(
    readPreviewChipColors(design.chipColors), readPreviewChipColors(design.previewChipColors)));
  const chipColorStyle = {
    ...(previewChipColors.generalBackground ? { "--menu-preview-chip-bg": previewChipColors.generalBackground } : {}),
    ...(previewChipColors.generalText ? { "--menu-preview-chip-text": previewChipColors.generalText } : {}),
    ...(previewChipColors.generalBorder ? { "--menu-preview-chip-border": previewChipColors.generalBorder } : {}),
    ...(previewChipColors.saleBackground ? { "--menu-preview-sale-chip-bg": previewChipColors.saleBackground } : {}),
    ...(previewChipColors.saleText ? { "--menu-preview-sale-chip-text": previewChipColors.saleText } : {}),
  };
  const backgrounds = getMenuDesignBackgrounds(templateKey,pageSettings);
  const titleColors = getTypographyTitleColorOverrides(templateKey,pageSettings);
  const sidebarInk = backgrounds.sidebar ? getSidebarAutoInk(backgrounds.sidebar) : "#191c1b";
  const pageNavInk = isAubeTableTemplate(templateKey) && backgrounds.page ? getDiningPageNavInk(backgrounds.page) : undefined;
  const sidebarColors = !basic && isAubeTableTemplate(templateKey);
  const style = { ...textColorStyle, ...chipColorStyle, ...menuAppearanceStyle(appearance,supportsCorners,album), ...(alignment ? {"--menu-representative-align":alignment,"--menu-representative-justify":alignment === "left" ? "flex-start" : alignment === "right" ? "flex-end" : "center","--menu-representative-logo-start":alignment === "left" ? "0px" : "auto","--menu-representative-logo-end":alignment === "right" ? "0px" : "auto"}:{}), ...(isAubeTableTemplate(templateKey) && surfaces.coverDescriptionColor ? {"--menu-cover-description-ink":surfaces.coverDescriptionColor}:{}), ...(titleColors.brand ? {"--menu-design-brand-ink":titleColors.brand}:{}), ...(titleColors.category ? {"--menu-design-category-ink":titleColors.category}:{}), ...(backgrounds.page ? {"--menu-design-page-bg":backgrounds.page}:{}), ...(isAubeTableTemplate(templateKey) && backgrounds.page ? {"--menu-design-page-rgb":getColorChannels(backgrounds.page)}:{}), ...(pageNavInk ? {"--menu-design-page-nav-ink":pageNavInk}:{}), ...(backgrounds.auxiliary ? {"--menu-design-aux-bg":backgrounds.auxiliary}:{}), ...(backgrounds.sidebar ? {"--menu-design-sidebar-bg":backgrounds.sidebar,"--menu-design-sidebar-ink":sidebarInk}:{}), ...(sidebarColors && backgrounds.sidebarActive ? {"--menu-design-sidebar-active":backgrounds.sidebarActive,"--menu-design-sidebar-active-ink":getSidebarAutoInk(backgrounds.sidebarActive)}:{}), ...(sidebarColors && backgrounds.sidebarText ? {"--menu-design-sidebar-text":backgrounds.sidebarText}:{}) } as CSSProperties;
  return <MenuDecorationContext value={{ decorations, album }}><div ref={scopeRef} className={styles.scope} data-menu-appearance={templateKey} data-decoration-neutral={basic && defaultLayout ? "true" : undefined} {...decorationProps.attributes}
    data-text-color-brand={supportsShapes && textColors.brand ? "custom" : undefined} data-text-color-category={supportsShapes && textColors.category ? "custom" : undefined}
    data-text-color-page-title={isAubeTableTemplate(templateKey) && textColors.pageTitle ? "custom" : undefined}
    data-text-color-price={(isAubeTableTemplate(templateKey) || supportsShapes) && textColors.price ? "custom" : undefined}
    data-text-color-product={supportsShapes && textColors.product ? "custom" : undefined} data-text-color-representative={supportsShapes && textColors.representative ? "custom" : undefined} data-text-color-supporting={supportsShapes && textColors.supporting ? "custom" : undefined} data-text-color-information={supportsShapes && textColors.information ? "custom" : undefined} style={{ ...style, ...decorationProps.style }} data-menu-appearance-basic={basic ? "true" : undefined} data-representative-align={alignment} data-cover-description-ink={isAubeTableTemplate(templateKey) && surfaces.coverDescriptionColor ? "custom" : undefined}
    data-preview-chip-background={previewChipColors.generalBackground ? "custom" : undefined} data-preview-chip-text={previewChipColors.generalText ? "custom" : undefined} data-preview-chip-border={isAubeTableTemplate(templateKey) && previewChipColors.generalBorder ? "custom" : undefined}
    data-preview-sale-chip-background={previewChipColors.saleBackground ? "custom" : undefined} data-preview-sale-chip-text={previewChipColors.saleText ? "custom" : undefined}
    data-design-brand-ink={supportsShapes && titleColors.brand ? "custom" : undefined} data-design-category-ink={supportsShapes && titleColors.category ? "custom" : undefined}
    data-design-page-background={supportsShapes && backgrounds.page ? "custom" : undefined} data-design-aux-background={basic && backgrounds.auxiliary ? "custom" : undefined} data-design-colored-panel={basic && backgrounds.coloredPanel ? "true" : undefined} data-design-sidebar-background={!basic && backgrounds.sidebar ? "custom" : undefined} data-design-sidebar-active={sidebarColors && backgrounds.sidebarActive ? "custom" : undefined} data-design-sidebar-text={sidebarColors && backgrounds.sidebarText ? "custom" : undefined}
    data-square-representative={squareRepresentative ? "true" : undefined}
    data-radius-cover={basic && appearance.imageRadii.cover != null ? "custom" : undefined} data-radius-item={supportsCorners && appearance.imageRadii.item != null ? "custom" : undefined}
    data-radius-widget={supportsCorners && appearance.imageRadii.widget != null ? "custom" : undefined} data-radius-logo={supportsCorners && appearance.imageRadii.logo != null ? "custom" : undefined}
    data-chip-shape={supportsCorners && appearance.chipShape !== "template" ? appearance.chipShape : undefined} data-album-image-ratio={album ? appearance.albumImageRatio : undefined}>{children}</div></MenuDecorationContext>;
}
