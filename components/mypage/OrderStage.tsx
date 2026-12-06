import { AmOpsChip, amStageTone } from "@/components/renewal/AmOps";
import { KITCHEN_STAGE_LABELS } from "@/lib/kitchen-order";

const labels: Record<string, string> = {
  ...KITCHEN_STAGE_LABELS,
  served: "픽업·서빙 완료",
  cancelled: "주문 취소",
};

/** Order stage as a tinted chip (renewal B, OpsSubB canvas): 조리전 accent, 조리중 info, 완료 success. */
export default function OrderStage({ status }: { status: string }) {
  const stage = status === "received" || status === "accepted" ? "before" : status;
  return <span className="site-order-stage" data-stage={stage}><AmOpsChip tone={amStageTone(status)}>{labels[stage] ?? status}</AmOpsChip></span>;
}
