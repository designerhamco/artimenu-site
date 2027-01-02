import { isDisplayMenuTemplate } from "./display-template-keys";
import { isKnownTemplateKey } from "@/lib/templates";
import { getTemplateCapabilities } from "@/lib/template-capabilities";
import { DESIGN_MENU_FOCUS_POLICY } from "@/lib/product-focus-policy";

export type DiningTemplateTier = "single" | "multi";

export type DiningTierFeatures = {
  discounts: boolean;
  widgets: boolean;
  multiPage: boolean;
  smartCall: boolean;
  order: boolean;
};

const DINING_TIER_FEATURES = {
  single: {
    discounts: true,
    widgets: true,
    multiPage: false,
    smartCall: true,
    order: true,
  },
  multi: {
    discounts: true,
    widgets: false,
    multiPage: true,
    smartCall: true,
    order: true,
  },
} as const satisfies Record<DiningTemplateTier, DiningTierFeatures>;

const SINGLE_DINING_PRODUCT_KEYS = new Set([
  "personal_trial_basic_1month",
  "business_basic_single_monthly",
  "business_basic_single_yearly",
]);

const MULTI_DINING_PRODUCT_KEYS = new Set([
  "business_basic_multi_monthly",
  "business_basic_multi_yearly",
]);

const LEGACY_DINING_PRODUCT_KEYS = new Set([
  "business_basic_monthly",
  "business_basic_yearly",
]);

export function getDiningTemplateTier(templateKey: string | null | undefined): DiningTemplateTier {
  return getTemplateCapabilities(templateKey).multiPage?.enabled ? "multi" : "single";
}

export function getDiningTierFeatures(tier: DiningTemplateTier): DiningTierFeatures {
  return {
    ...DINING_TIER_FEATURES[tier],
    smartCall: DINING_TIER_FEATURES[tier].smartCall && DESIGN_MENU_FOCUS_POLICY.smartCall,
  };
}

export function getDiningTemplateFeatures(templateKey: string | null | undefined): DiningTierFeatures {
  if (!templateKey || isDisplayMenuTemplate(templateKey) || !isKnownTemplateKey(templateKey)) return { discounts: false, widgets: false, multiPage: false, smartCall: false, order: false };
  return getDiningTierFeatures(getDiningTemplateTier(templateKey));
}

export function getDiningProductTier(productKey: string | null | undefined): DiningTemplateTier | null {
  if (!productKey) return null;
  if (SINGLE_DINING_PRODUCT_KEYS.has(productKey)) return "single";
  if (MULTI_DINING_PRODUCT_KEYS.has(productKey)) return "multi";
  return null;
}

export function isLegacyDiningProductKey(productKey: string | null | undefined) {
  return Boolean(productKey && LEGACY_DINING_PRODUCT_KEYS.has(productKey));
}

export function isDiningProductCompatibleWithTemplate(
  productKey: string | null | undefined,
  templateKey: string | null | undefined,
) {
  if (isLegacyDiningProductKey(productKey)) return true;

  const productTier = getDiningProductTier(productKey);
  return productTier ? productTier === getDiningTemplateTier(templateKey) : true;
}

export function getDiningTierLabel(tier: DiningTemplateTier) {
  return tier === "multi" ? "다이닝" : "베이직";
}
