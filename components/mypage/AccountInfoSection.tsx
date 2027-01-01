import Link from "next/link";
import type { ReactNode } from "react";

import { Lock, MessageSquare } from "@/app/components/ui/site-icon";
import { AmNotice, amButtonClass } from "@/components/renewal";
import { AmPill, AmScope, AmSectionTitle } from "@/components/renewal/account";
import InfoTooltip from "@/components/ui/InfoTooltip";

import ApplicationActions from "@/components/purchase-application/ApplicationActions";
import { APPLICATION_TONES } from "@/components/purchase-application/ApplicationCard";
import { APPLICATION_STATUS_LABELS } from "@/lib/purchase-application";
import { formatApplicationDate, type PurchaseApplicationView } from "@/lib/purchase-application-view";

import AccountDeletionPanel from "./AccountDeletionPanel";
import KakaoLinkButton, { KakaoLinkResult } from "@/components/mypage/KakaoLinkButton";
import AccountIdCopyButton from "./AccountIdCopyButton";
import AccountNameEditor from "./AccountNameEditor";
import ContactProfileEditor from "./ContactProfileEditor";
import MarketingConsentSettings from "./MarketingConsentSettings";
import ProfileImageEditor from "./ProfileImageEditor";
import TwoFactorCard from "./TwoFactorCard";

export type AccountInfoBusiness = {
  businessName: string;
  representativeName: string;
  registrationNumber: string;
  businessStatus: string;
  taxType: string;
  verified: boolean;
  verificationLabel: string;
  verifiedAt: string;
};

type AccountInfoSectionProps = {
  userId: string;
  /** 사장 accounts keep the orange avatar. */
  owner?: boolean;
  name: string;
  /** 계정 이름 (2026-12-13): 저장한 이름 → 상호 → 가입 때 이름. 없으면 null. */
  accountName: string | null;
  email: string | null;
  avatarUrl: string | null;
  providerLabel: string;
  linkedProviderLabels: string[];
  /** Kakao is not one of the account's sign-in methods yet. */
  canLinkKakao: boolean;
  createdAt: string;
  lastSignInAt: string;
  business: AccountInfoBusiness | null;
  businessError: boolean;
  /** 대표자 확인 (2027-01-01). 기능이 꺼져 있으면 넘기지 않는다. */
  representativeCheck?: { method: string | null; application: PurchaseApplicationView | null };
  contact: { name: string; phone: string; email: string; loadFailed: boolean };
  marketing: { accepted: boolean; consentedAt: string | null; withdrawnAt: string | null };
  deletion: { hasActiveBusinessSubscription: boolean; hasAnyMenuSite: boolean };
  /** 보안 3단계 (2026-12-10): 인증 앱 2단계 인증을 켠 날짜. 꺼져 있으면 null. */
  twoFactorEnabledAt?: string | null;
};

function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div className="am-acc-row"><dt>{label}</dt><dd>{children}</dd></div>;
}

/**
 * 계정 정보 (2026-12-04 renewal, Acc / AccMobile / AccStates canvas). Four white cards — 로그인 정보 (profile photo,
 * sign-in facts, 비밀번호 재설정, copyable user ID), 사업자 정보 (read-only, 1:1 문의 button), 담당자 정보 (수정 dialog),
 * 광고성 정보 수신 (switch in the head) — and a quiet 회원탈퇴 row. Data loading and every save path are unchanged.
 */
export default function AccountInfoSection(props: AccountInfoSectionProps) {
  const { business, contact, representativeCheck } = props;
  // 서류를 보고 있거나 반려된 신청만 상태를 바꿔 보여 준다. 확인이 끝나면 평소 화면에 한 줄만 는다.
  const application = representativeCheck?.application?.status === "approved" ? null : representativeCheck?.application ?? null;
  const applicationStatus = application?.status as "reviewing" | "rejected" | undefined;
  return (
    <AmScope>
      <section id="account-info" className="am-card" aria-labelledby="account-login-title">
        <div className="am-acc-head"><AmSectionTitle id="account-login-title">로그인 정보</AmSectionTitle></div>
        <ProfileImageEditor userId={props.userId} name={props.name} email={props.email} imageUrl={props.avatarUrl} owner={props.owner} />
        <dl className="am-acc-rows">
          <Row label="계정 이름"><AccountNameEditor name={props.accountName} staffOnly={!props.owner} /></Row>
          <Row label="로그인 이메일">{props.email ?? "이메일 정보 없음"}</Row>
          <Row label="가입 방식">
            {props.providerLabel}
            {props.linkedProviderLabels.map(label => <span key={label} className="am-acc-chip">{label} 연결됨</span>)}
            {props.canLinkKakao ? <KakaoLinkButton /> : null}
            <KakaoLinkResult />
          </Row>
          <Row label="비밀번호">
            <Link href="/forgot-password" className={amButtonClass({ size: "sm" })}><Lock aria-hidden="true" />비밀번호 재설정</Link>
          </Row>
          <Row label="가입일">{props.createdAt}</Row>
          <Row label="최근 로그인">{props.lastSignInAt}</Row>
          <Row label="사용자 ID"><span className="am-acc-mono" title={props.userId}>{props.userId}</span><AccountIdCopyButton value={props.userId} /></Row>
        </dl>
      </section>

      <TwoFactorCard enabledAt={props.twoFactorEnabledAt ?? null} />

      <section className="am-card" aria-labelledby="account-business-title">
        <div className="am-acc-head">
          <span className="am-inline">
            <AmSectionTitle id="account-business-title">사업자 정보</AmSectionTitle>
            <InfoTooltip label="사업자 정보 안내">사업자 인증 정보는 결제와 서비스 이용 기준으로 쓰여요. 여기서는 바꿀 수 없어요.</InfoTooltip>
          </span>
          {business && applicationStatus ? <AmPill tone={APPLICATION_TONES[applicationStatus]}>{APPLICATION_STATUS_LABELS[applicationStatus]}</AmPill>
            : business ? <AmPill tone={business.verified ? "success" : "neutral"}>{business.verificationLabel}</AmPill> : props.businessError ? null : <AmPill>인증 전</AmPill>}
        </div>
        {business && application?.rejectReason ? <div className="am-pa-reason">{application.rejectReason}</div> : null}
        {business ? (
          <dl className="am-acc-rows">
            <Row label="상호">{business.businessName}</Row>
            <Row label="대표자명">{business.representativeName}</Row>
            <Row label="사업자등록번호">{business.registrationNumber}</Row>
            <Row label="사업자 상태">{business.businessStatus}</Row>
            <Row label="과세 유형">{business.taxType}</Row>
            <Row label="인증일">{business.verifiedAt}</Row>
            {representativeCheck ? <Row label="대표자 확인">{applicationStatus === "reviewing" ? "서류 확인 중" : applicationStatus === "rejected" ? "확인하지 못했어요"
              : representativeCheck.method === "document" ? "서류로 확인" : representativeCheck.method === "phone" ? "휴대폰으로 확인" : "확인 전"}</Row> : null}
            {application ? <Row label="서류 보낸 날">{formatApplicationDate(application.submittedAt)}</Row> : null}
          </dl>
        ) : props.businessError ? null : (
          <div className="am-acc-empty">
            <b>아직 인증한 사업자 정보가 없어요</b>
            <span>메뉴판 구독을 시작할 때 사업자 인증을 함께 진행해요.</span>
            <Link href="/templates" className={amButtonClass({ size: "sm" })}>구독 시작하기</Link>
          </div>
        )}
        {props.businessError ? <AmNotice tone="warning">사업자 정보를 불러오지 못했어요. 잠시 후 다시 확인해 주세요.</AmNotice> : null}
        {business && application ? (
          <div className="am-acc-foot">
            <span>{applicationStatus === "rejected" ? "서류를 다시 보내면 확인을 이어서 해요." : "영업일 1일 안에 알려 드려요."}</span>
            <ApplicationActions application={application} place="account" />
          </div>
        ) : business ? (
          <div className="am-acc-foot">
            <span>사업자 정보를 바꾸려면 고객지원에 문의해 주세요.</span>
            <Link href="/mypage?tab=inquiries" className={amButtonClass({ size: "sm" })}><MessageSquare aria-hidden="true" />1:1 문의</Link>
          </div>
        ) : null}
      </section>

      <section className="am-card" aria-labelledby="account-contact-title">
        <div className="am-acc-head">
          <span className="am-inline">
            <AmSectionTitle id="account-contact-title">담당자 정보</AmSectionTitle>
            <InfoTooltip label="담당자 정보 안내">문의 답변과 서비스 안내는 담당자 정보로 보내 드려요.</InfoTooltip>
          </span>
          <ContactProfileEditor contactName={contact.name} contactPhone={contact.phone} notificationEmail={contact.email} />
        </div>
        <dl className="am-acc-rows">
          <Row label="담당자명">{contact.name || "등록된 담당자명 없음"}</Row>
          <Row label="연락처">{contact.phone || "등록된 연락처 없음"}</Row>
          <Row label="문의·알림 받을 이메일">{contact.email || "이메일 정보 없음"}</Row>
        </dl>
        {contact.loadFailed ? <AmNotice tone="warning">담당자 정보를 불러오지 못했어요. 저장한 정보가 보이지 않으면 잠시 후 다시 시도해 주세요.</AmNotice> : null}
      </section>

      <MarketingConsentSettings initialAccepted={props.marketing.accepted} consentedAt={props.marketing.consentedAt} withdrawnAt={props.marketing.withdrawnAt} />

      <AccountDeletionPanel hasActiveBusinessSubscription={props.deletion.hasActiveBusinessSubscription} hasAnyMenuSite={props.deletion.hasAnyMenuSite} />
    </AmScope>
  );
}
