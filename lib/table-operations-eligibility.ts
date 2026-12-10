import { getDiningTemplateFeatures } from "@/lib/dining-product-tiers";
import { accessAllowsTierFeature, type ServiceTier, type ServiceTierFeature } from "@/lib/service-tiers";

// Runtime flags are emergency switches, not a list of individually onboarded shops.
// Eligibility must come from server-resolved lifecycle data, never saved plan labels alone.
export function isPaidTableOperationsEligible(
  access: { planType: string | null; serviceTier?: ServiceTier | null; canEdit: boolean; canUseWriteActions: boolean } | null,
  templateKey: string | null | undefined,
  feature: ServiceTierFeature = "tables",
) {
  return Boolean(access && accessAllowsTierFeature(access, feature)
    && access.canEdit && access.canUseWriteActions
    && getDiningTemplateFeatures(templateKey).order);
}
