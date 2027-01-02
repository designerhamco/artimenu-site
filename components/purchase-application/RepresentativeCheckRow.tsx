import { CheckRow } from "@/components/renewal/AmPurchaseApplication";
import { AmButton } from "@/components/renewal/button";
import type { PhoneCheckState } from "./useRepresentativePhoneCheck";

type RepresentativeCheckRowProps = {
  /** 휴대폰 본인인증을 쓸 수 있는지. 아니면 서류로만 확인한다. */
  phoneAvailable: boolean;
  phoneState: PhoneCheckState;
  businessVerified: boolean;
  checked: boolean;
  /** 이 화면에서 방금 인증했을 때만 있다. */
  checkedAt?: string | null;
  representativeName: string;
  /** 필수 항목과 약관 동의를 마쳐야 서류를 보낼 수 있다. */
  canSendDocuments: boolean;
  busy: boolean;
  onPhone: () => void;
  onDocuments: () => void;
};

const DOCUMENTS_LOCKED = "위의 필수 항목과 약관 동의를 마치면 서류를 보낼 수 있어요.";

/** 구매 화면의 대표자 확인 한 줄 */
export default function RepresentativeCheckRow({ phoneAvailable, phoneState, businessVerified, checked, checkedAt, representativeName, canSendDocuments, busy, onPhone, onDocuments }: RepresentativeCheckRowProps) {
  if (checked) {
    return checkedAt
      ? <CheckRow mark={2} state="done" title="대표자 본인인증 완료">{representativeName} · {new Date(checkedAt).toLocaleDateString("ko-KR")} 인증</CheckRow>
      : <CheckRow mark={2} state="done" title="대표자 확인 완료">전에 확인했어요. 다시 하지 않아도 돼요.</CheckRow>;
  }
  if (!businessVerified) {
    return (
      <CheckRow mark={2} state="wait" title={phoneAvailable ? "대표자 본인인증" : "대표자 확인"} action={phoneAvailable ? <AmButton size="lg" disabled>본인인증하기</AmButton> : undefined}>
        사업자 확인을 마치면 할 수 있어요.
      </CheckRow>
    );
  }
  if (!phoneAvailable) {
    return (
      <CheckRow mark={2} state="now" title="대표자 확인" action={<AmButton variant="primary" size="lg" disabled={!canSendDocuments || busy} onClick={onDocuments}>서류로 확인받기</AmButton>}>
        {canSendDocuments ? "대표자가 신청했거나 대표자가 맡긴 신청인지 서류로 확인해요. 한 번만 하면 돼요." : DOCUMENTS_LOCKED}
      </CheckRow>
    );
  }
  if (phoneState.type === "idle" || phoneState.type === "checking") {
    const checking = phoneState.type === "checking";
    const slow = phoneState.type === "checking" && phoneState.slow;
    return (
      <CheckRow mark={2} state="now" title="대표자 본인인증" action={<AmButton variant="primary" size="lg" disabled={checking || busy} onClick={onPhone}>{checking ? "확인 중..." : "본인인증하기"}</AmButton>} help={slow ? {
        text: "인증 창이 안 보이면 다른 창 뒤에 있거나 열리지 않은 거예요. 다시 열어 주세요.",
        actions: <AmButton variant="primary" disabled={busy} onClick={onPhone}>인증 창 다시 열기</AmButton>,
      } : undefined}>
        대표자 <b>{representativeName}</b> 님 이름의 휴대폰으로 인증해 주세요. 한 번만 하면 돼요.
      </CheckRow>
    );
  }
  const differs = phoneState.type === "differs";
  return (
    <CheckRow mark={2} state="fail" title={differs ? "대표자와 이름이 달라요" : "본인인증을 마치지 못했어요"} help={{
      text: <>
        {differs
          ? "대표자가 옆에 있으면 대표자 휴대폰으로 다시 인증해 주세요. 직원이나 가족이 대신 신청한다면 서류로 확인받을 수 있어요."
          : "다시 인증해 주세요. 휴대폰 인증이 어렵다면 서류로 확인받을 수 있어요."}
        {canSendDocuments ? null : ` ${DOCUMENTS_LOCKED}`}
      </>,
      actions: <>
        <AmButton variant="primary" disabled={busy} onClick={onPhone}>{differs ? "대표자 휴대폰으로 인증" : "다시 인증하기"}</AmButton>
        <AmButton disabled={!canSendDocuments || busy} onClick={onDocuments}>서류로 확인받기</AmButton>
      </>,
    }}>
      {phoneState.type === "failed" ? phoneState.message : "인증한 이름이 사업자의 대표자명과 달라요."}
    </CheckRow>
  );
}
