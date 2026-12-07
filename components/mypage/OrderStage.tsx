import { AmOpsChip, amStageTone } from "@/components/renewal/AmOps";
import { KITCHEN_STAGE_LABELS } from "@/lib/kitchen-order";
import type { OrderAcceptStage } from "@/lib/order-accept";

const labels: Record<string, string> = {
  ...KITCHEN_STAGE_LABELS,
  served: "픽업·서빙 완료",
  cancelled: "주문 취소",
};

/**
 * Order stage as a tinted chip (renewal B, OpsSubB canvas): 조리전 accent, 조리중 info, 완료 success. With counter
 * acceptance (renewal C step 2) a waiting order reads 접수 전 (accent) and an accepted one 조리 전 (neutral).
 */
export default function OrderStage({ status, accept }: { status: string; accept?: OrderAcceptStage }) {
  if (accept) return <span className="am-order-stage" data-stage={accept === "waiting" ? "accept" : "before"}>
    <AmOpsChip tone={accept === "waiting" ? "accent" : "neutral"}>{accept === "waiting" ? "접수 전" : labels.before}</AmOpsChip>
  </span>;
  const stage = status === "received" || status === "accepted" ? "before" : status;
  return <span className="am-order-stage" data-stage={stage}><AmOpsChip tone={amStageTone(status)}>{labels[stage] ?? status}</AmOpsChip></span>;
}
