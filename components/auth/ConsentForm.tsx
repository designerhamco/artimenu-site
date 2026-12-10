"use client";

import { useState } from "react";

import { agreeToCurrentPoliciesAction, signOutFromConsentAction } from "@/app/consent/actions";
import { ConsentAgreementBox, type ConsentAgreementItem } from "@/components/consent/ConsentAgreementBox";
import {
  MarketingConsentDocument,
  PrivacyCollectionConsentDocument,
  TermsDocumentEmbed,
} from "@/components/legal/SignUpConsentDocuments";

type ConsentKey = "termsAccepted" | "privacyAccepted" | "marketingAccepted";

const REQUIRED_ITEMS: readonly ConsentAgreementItem[] = [
  {
    key: "termsAccepted",
    label: "[필수] 아티메뉴 이용약관에 동의합니다.",
    required: true,
    href: "/terms",
    detailTitle: "아티메뉴 이용약관",
    detail: <TermsDocumentEmbed />,
  },
  {
    key: "privacyAccepted",
    label: "[필수] 개인정보 수집·이용에 동의합니다.",
    required: true,
    href: "/privacy",
    detailTitle: "개인정보 수집·이용 안내",
    detail: <PrivacyCollectionConsentDocument />,
  },
];

const MARKETING_ITEM: ConsentAgreementItem = {
  key: "marketingAccepted",
  label: "[선택] 이벤트·혜택·신규 템플릿·AI 기능 업데이트 등 광고성 정보 수신에 동의합니다.",
  detailTitle: "마케팅 정보 수신 동의 안내",
  detail: <MarketingConsentDocument />,
};

/** 6단계 (2026-12-10): 가입 화면과 같은 동의 항목으로 현재 버전 약관 동의를 받는다. */
export default function ConsentForm({ next, askMarketing, errorMessage }: { next: string; askMarketing: boolean; errorMessage: string | null }) {
  const items = askMarketing ? [...REQUIRED_ITEMS, MARKETING_ITEM] : REQUIRED_ITEMS;
  const [values, setValues] = useState<Record<ConsentKey, boolean>>({ termsAccepted: false, privacyAccepted: false, marketingAccepted: false });
  const [active, setActive] = useState<ConsentKey | null>(null);
  const canSubmit = values.termsAccepted && values.privacyAccepted;

  return (
    <div className="site-auth-content">
      {errorMessage ? (
        <div className="site-notice site-notice-error mb-6 px-4 py-3 text-copy font-semibold" role="alert">{errorMessage}</div>
      ) : null}
      <form action={agreeToCurrentPoliciesAction} className="space-y-5">
        <input type="hidden" name="next" value={next} />
        {askMarketing ? <input type="hidden" name="marketingAsked" value="1" /> : null}
        <ConsentAgreementBox<ConsentKey>
          values={values}
          items={items}
          activeKey={active}
          onChange={(key, checked) => setValues(current => ({ ...current, [key]: checked }))}
          onToggleAll={checked => setValues({ termsAccepted: checked, privacyAccepted: checked, marketingAccepted: askMarketing && checked })}
          onOpen={setActive}
          onClose={() => setActive(null)}
        />
        <button type="submit" disabled={!canSubmit} data-button-width="full" className="site-button site-button-primary site-button-lg">
          동의하고 계속하기
        </button>
      </form>
      <form action={signOutFromConsentAction} className="mt-4 text-center">
        <button type="submit" className="type-body-sm font-medium text-zinc-500 underline underline-offset-4 hover:text-zinc-950">
          동의하지 않고 로그아웃
        </button>
      </form>
    </div>
  );
}
