import { getCatalogDesign, getCatalogStartHref } from "@/lib/catalog-designs";
import { isApplicantRelation, type ApplicantRelation, type PurchaseApplicationStatus } from "@/lib/purchase-application";
import { SERVICE_TIER_LABELS, type ServiceTier } from "@/lib/service-tiers";

/** 신청한 사람의 화면에 쓰는 값. 모두 본인이 적은 내용이다. */
export type PurchaseApplicationView = {
  id: string;
  status: PurchaseApplicationStatus;
  menuName: string;
  serviceLabel: string;
  templateName: string;
  templateKey: string;
  designId: string;
  slug: string;
  tierLabel: string | null;
  regularAmount: number;
  discountAmount: number;
  amount: number;
  relation: ApplicantRelation;
  submittedAt: string;
  rejectReason: string | null;
  approvedUntil: string | null;
  /** 내용을 채운 구매 화면으로 돌아가는 주소 */
  changeHref: string;
  order: Record<string, unknown>;
};

const SERVICE_LABELS = { basic: "베이직", dining: "다이닝", display: "디스플레이" } as const;

export function formatApplicationDate(value: string | null | undefined, withTime = false) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "-";
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date).map(part => [part.type, part.value]));
  return `${parts.year}.${parts.month}.${parts.day}${withTime ? ` ${parts.hour}:${parts.minute}` : ""}`;
}

export function toPurchaseApplicationView(row: {
  id: string; status: string; slug: string; order_payload: unknown; applicant_relation: string;
  submitted_at: string; reject_reason: string | null; approved_until: string | null;
}): PurchaseApplicationView {
  const object = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? value : {}) as Record<string, unknown>;
  const order = object(row.order_payload);
  const promotion = object(order.promotion);
  const text = (key: string) => (typeof order[key] === "string" ? order[key] as string : "");
  const number = (value: unknown, fallback: number) => (typeof value === "number" && Number.isFinite(value) ? value : fallback);
  const amount = number(order.amount, 0);
  const templateKey = text("template_key");
  const design = getCatalogDesign(text("menuDesignId") || templateKey);
  const tier = text("serviceTier");
  return {
    id: row.id,
    status: row.status as PurchaseApplicationStatus,
    menuName: text("menuName") || row.slug,
    serviceLabel: design ? SERVICE_LABELS[design.service] : "메뉴판",
    templateName: design?.name ?? "메뉴판",
    templateKey,
    designId: design?.id ?? templateKey,
    slug: row.slug,
    tierLabel: Object.hasOwn(SERVICE_TIER_LABELS, tier) ? SERVICE_TIER_LABELS[tier as ServiceTier].short : null,
    regularAmount: number(promotion.originalAmount, amount),
    discountAmount: number(promotion.discountAmount, 0),
    amount,
    relation: isApplicantRelation(row.applicant_relation) ? row.applicant_relation : "employee",
    submittedAt: row.submitted_at,
    rejectReason: row.reject_reason,
    approvedUntil: row.approved_until,
    changeHref: design ? `${getCatalogStartHref(design.service, design.templateKey, design.id)}&change=1` : "/templates",
    order,
  };
}
