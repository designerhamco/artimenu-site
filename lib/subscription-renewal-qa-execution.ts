const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type RenewalPostExecutionDecision =
  | {
      ok: true;
      execute: boolean;
      dryRun: boolean;
      targetSubscriptionId: string | null;
      requireTestBillingChannel: boolean;
      mode: "global_dry_run" | "global_execute" | "targeted_dry_run" | "targeted_test_execute";
    }
  | {
      ok: false;
      status: 400 | 403;
      message: string;
    };

export function getSubscriptionRenewalQaAllowedIds(value: string | undefined) {
  return Array.from(new Set(
    (value ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter((item) => UUID_PATTERN.test(item)),
  ));
}

export function resolveSubscriptionRenewalPostExecution({
  requestedExecute,
  requestedDryRun,
  rawTargetSubscriptionId,
  globalExecuteEnabled,
  qaExecuteEnabled,
  qaAllowedSubscriptionIds,
}: {
  requestedExecute: boolean;
  requestedDryRun: boolean;
  rawTargetSubscriptionId: unknown;
  globalExecuteEnabled: boolean;
  qaExecuteEnabled: boolean;
  qaAllowedSubscriptionIds: string[];
}): RenewalPostExecutionDecision {
  const targetSubscriptionId = typeof rawTargetSubscriptionId === "string"
    ? rawTargetSubscriptionId.trim()
    : "";

  if (rawTargetSubscriptionId != null && !targetSubscriptionId) {
    return { ok: false, status: 400, message: "대상 구독 ID를 확인해 주세요." };
  }

  if (targetSubscriptionId && !UUID_PATTERN.test(targetSubscriptionId)) {
    return { ok: false, status: 400, message: "대상 구독 ID 형식이 올바르지 않습니다." };
  }

  const shouldExecute = requestedExecute && !requestedDryRun;
  if (!shouldExecute) {
    return {
      ok: true,
      execute: false,
      dryRun: true,
      targetSubscriptionId: targetSubscriptionId || null,
      requireTestBillingChannel: false,
      mode: targetSubscriptionId ? "targeted_dry_run" : "global_dry_run",
    };
  }

  if (targetSubscriptionId) {
    if (
      !qaExecuteEnabled
      || qaAllowedSubscriptionIds.length !== 1
      || qaAllowedSubscriptionIds[0] !== targetSubscriptionId
    ) {
      return {
        ok: false,
        status: 403,
        message: "허용된 테스트 구독만 개별 실행할 수 있습니다.",
      };
    }

    return {
      ok: true,
      execute: true,
      dryRun: false,
      targetSubscriptionId,
      requireTestBillingChannel: true,
      mode: "targeted_test_execute",
    };
  }

  if (!globalExecuteEnabled) {
    return {
      ok: false,
      status: 403,
      message: "전체 구독 갱신 실행 설정이 비활성화되어 있습니다.",
    };
  }

  return {
    ok: true,
    execute: true,
    dryRun: false,
    targetSubscriptionId: null,
    requireTestBillingChannel: false,
    mode: "global_execute",
  };
}
