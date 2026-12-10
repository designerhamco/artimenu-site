"use client";

import { FieldMessage } from "@/app/components/ui/field-message";
import { PasswordField } from "@/app/components/ui/password-field";
import { useMemo, useState } from "react";

import { getPasswordPolicyMessage, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, PASSWORD_RULE_HINT } from "@/lib/password-policy";
import TurnstileField from "@/components/auth/TurnstileField";
import { ConsentAgreementBox, type ConsentAgreementItem } from "@/components/consent/ConsentAgreementBox";
import {
  MarketingConsentDocument,
  PrivacyCollectionConsentDocument,
  TermsDocumentEmbed,
} from "@/components/legal/SignUpConsentDocuments";

type SignUpAgreementFieldsProps = {
  action: (formData: FormData) => void | Promise<void>;
  safeNext: string;
};

type SignUpConsentKey = "termsAccepted" | "privacyAccepted" | "marketingAccepted";

const signUpConsentItems: readonly ConsentAgreementItem[] = [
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
  {
    key: "marketingAccepted",
    label: "[선택] 이벤트·혜택·신규 템플릿·AI 기능 업데이트 등 광고성 정보 수신에 동의합니다.",
    detailTitle: "마케팅 정보 수신 동의 안내",
    detail: <MarketingConsentDocument />,
  },
];

export default function SignUpAgreementFields({ action, safeNext }: SignUpAgreementFieldsProps) {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consents, setConsents] = useState<Record<SignUpConsentKey, boolean>>({
    termsAccepted: false,
    privacyAccepted: false,
    marketingAccepted: false,
  });
  const [activeConsent, setActiveConsent] = useState<SignUpConsentKey | null>(null);

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const requiredConsentsAccepted = consents.termsAccepted && consents.privacyAccepted;
  const passwordMessage = password.length > 0 ? getPasswordPolicyMessage(password.trim(), email) : null;
  const canSubmit = displayName.trim().length > 0 && isEmailValid && password.length > 0 && !passwordMessage && requiredConsentsAccepted;
  const consentAgreedAt = useMemo(() => (requiredConsentsAccepted ? new Date().toISOString() : ""), [requiredConsentsAccepted]);

  function updateConsent(key: SignUpConsentKey, checked: boolean) {
    setConsents((current) => ({ ...current, [key]: checked }));
  }

  function toggleAllConsents(checked: boolean) {
    setConsents({
      termsAccepted: checked,
      privacyAccepted: checked,
      marketingAccepted: checked,
    });
  }

  return (
    <>
      <form action={action} className="space-y-5">
        <input type="hidden" name="next" value={safeNext} />
        <input type="hidden" name="consentAgreedAt" value={consentAgreedAt} />
        <input type="hidden" name="consentContext" value="sign_up" />

        <div>
          <h2 className="type-content-title">이메일로 계정 만들기</h2>
          <p className="mt-2 break-keep text-copy font-semibold leading-relaxed text-zinc-500">
            카카오 계정이 없거나 이메일 가입을 원하는 경우 사용할 수 있습니다.
          </p>
        </div>

        <div>
          <label htmlFor="displayName" className="mb-2 block text-copy font-medium">
            이름 또는 매장명
          </label>
          <input
            id="displayName"
            name="displayName"
            type="text"
            required
            autoComplete="name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            className="site-field w-full"
            placeholder="강남 비스트로"
          />
        </div>

        <div>
          <label htmlFor="email" className="mb-2 block text-copy font-medium">
            이메일 주소
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="site-field w-full"
            placeholder="owner@example.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-2 block text-copy font-medium">
            비밀번호
          </label>
          <PasswordField
            id="password"
            name="password"
            required
            minLength={PASSWORD_MIN_LENGTH}
            maxLength={PASSWORD_MAX_LENGTH}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={PASSWORD_RULE_HINT}
            aria-invalid={passwordMessage ? true : undefined}
            aria-describedby="password-rule"
          />
          {passwordMessage ? (
            <FieldMessage id="password-rule" className="mt-2">{passwordMessage}</FieldMessage>
          ) : (
            <p id="password-rule" className="mt-2 text-support font-medium text-zinc-500">{PASSWORD_RULE_HINT}</p>
          )}
        </div>

        <ConsentAgreementBox<SignUpConsentKey>
          values={consents}
          items={signUpConsentItems}
          activeKey={activeConsent}
          onChange={updateConsent}
          onToggleAll={toggleAllConsents}
          onOpen={setActiveConsent}
          onClose={() => setActiveConsent(null)}
        />

        <TurnstileField />

        <button
          type="submit"
          disabled={!canSubmit}
          data-button-width="full"
          className="site-button site-button-primary site-button-lg"
        >
          이메일로 가입하기
        </button>
      </form>
    </>
  );
}
