/** 국세청 사업자 상태 (b_stt_cd: 01 계속사업자 · 02 휴업자 · 03 폐업자). 구매는 영업 중인 사업자만 할 수 있다. */
export type BusinessStopReason = "suspended" | "closed";

export function getBusinessStopReason(status: string | null | undefined, statusCode?: string | null): BusinessStopReason | null {
  const code = statusCode?.trim();
  const label = status?.replace(/\s/g, "") ?? "";

  if (code === "03" || label.startsWith("폐업")) return "closed";
  if (code === "02" || label.startsWith("휴업")) return "suspended";
  return null;
}

export const BUSINESS_NOT_OPERATING_TITLE = "영업 중인 사업자가 아니에요";

export const BUSINESS_STOP_MESSAGES: Record<BusinessStopReason, string> = {
  closed: "국세청에 폐업으로 등록돼 있어요. 사업자등록번호를 다시 확인해 주세요.",
  suspended: "국세청에 휴업으로 등록돼 있어요. 영업을 다시 시작한 뒤 인증해 주세요.",
};
