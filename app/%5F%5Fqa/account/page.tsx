import { readFileSync } from "node:fs";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import ResetPasswordForm from "@/app/reset-password/ResetPasswordForm";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import AccountInfoSection from "@/components/mypage/AccountInfoSection";
import AccountPageContent from "@/components/mypage/AccountPageContent";
import AiCreditRechargePanel from "@/components/mypage/AiCreditRechargePanel";
import { MypageAccountCard, MypageNavigation, MypageSignOut } from "@/components/mypage/MypageSidebar";
import { AmButton } from "@/components/renewal";
import { AmPill, AmScope, AmSectionTitle, AmSegTabs } from "@/components/renewal/account";

export const metadata = { title: "Account fixture", robots: { index: false, follow: false } };

const EMAIL = "owner@example.com";

/** 로컬 예시 화면만: 계정 정보 · 비밀번호 재설정 메일과 새 비밀번호 · 인증 앱 · AI 크레딧. 저장하거나 보내거나 결제하지 않는다.
 *  값의 모양은 app/mypage/page.tsx, app/reset-password/page.tsx와 같게 둔다. ?view=info|two-factor|credits|charged|mail|reset|authenticator */
export default async function AccountFixture({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view = "info" } = await searchParams;

  if (view === "mail") {
    const mail = readFileSync("docs/auth-email-templates/reset-password.html", "utf8").replaceAll("{{ .SiteURL }}", "https://artimenu.kr").replaceAll("{{ .TokenHash }}", "example");
    return <main className="bg-white"><p style={{ padding: "20px 24px 0", fontSize: 19, fontWeight: 700 }}>[아티메뉴] 비밀번호 재설정 안내</p><div dangerouslySetInnerHTML={{ __html: mail }} /></main>;
  }
  if (view === "reset") return (
    <>
      <OfficialSiteNavbar showSupportLauncher={false} />
      <main className="site-gutter site-auth-page bg-white text-zinc-950"><div className="site-auth-content"><div className="site-auth-form">
        <div className="site-auth-header"><h1 className="type-page-title">새 비밀번호 설정</h1></div>
        <ResetPasswordForm recoveryAuthorized />
      </div></div></main>
    </>
  );
  // 특정 회사의 앱이 아니라, 어느 인증 앱에서나 보이는 모양만 그린다.
  if (view === "authenticator") return (
    <main className="bg-white text-zinc-950" style={{ minHeight: "100vh", padding: "28px 20px" }}>
      <h1 style={{ fontSize: 24, fontWeight: 700 }}>인증 앱</h1>
      <section style={{ marginTop: 24, padding: "20px 0", borderTop: "2px solid #000", borderBottom: "1px solid #e2e2e2" }}>
        <p style={{ fontSize: 17, fontWeight: 700 }}>아티메뉴</p>
        <p style={{ marginTop: 2, fontSize: 14, color: "#707070" }}>{EMAIL}</p>
        <p style={{ marginTop: 12, fontSize: 48, fontWeight: 700, lineHeight: 1.2 }}>482 716</p>
        <p style={{ marginTop: 8, fontSize: 14, color: "#707070" }}>30초마다 바뀌어요</p>
      </section>
    </main>
  );

  const credits = view === "credits" || view === "charged", charged = view === "charged", remaining = charged ? 32 : 2;
  const history = [...(charged ? [["AI 크레딧 30개", "계정 공용 · 결제번호 ai-mjx…4f2a", "2027. 01. 02. 오전 10:12", "₩3,900", 30, 32]] : []), ["AI 메뉴 정리", "REAL MATCHA", "2026. 12. 28. 오후 03:40", "", -3, 2], ["AI 설명 작성", "REAL MATCHA", "2026. 12. 28. 오후 03:21", "", -1, 5], ["AI 웰컴 크레딧 지급", "REAL MATCHA", "2026. 10. 20. 오전 09:12", "", 6, 6]] as [string, string, string, string, number, number][];
  return (
    <>
      <OfficialSiteNavbar showSupportLauncher={false} />
      <main className="site-management-scope site-account-page site-page-spacing-compact min-h-screen bg-white text-zinc-950" data-page-canvas="muted">
        <AccountPageContent sidebar={<>
          <MypageAccountCard userId="guide-owner" name="리얼말차" email={EMAIL} role="사장" aiCredits={credits ? remaining : 30} staffCount={1} />
          <MypageNavigation active={credits ? "payments" : "account"} totalMenuCount={1} canShowOwnerCommerce />
          <MypageSignOut />
        </>} title={credits ? "구독/결제 내역" : "계정 정보"}>
          {credits ? (
            <AmScope>
              <AmSegTabs label="구독/결제 내역 탭" items={[{ label: "결제내역", href: "?", active: false }, { label: "AI 크레딧", href: "?view=credits", active: true }, { label: "알림톡", href: "?", active: false }]} />
              <AiCreditRechargePanel menuSiteId="guide" menuName="REAL MATCHA" userId="guide-owner" accountSummaryOnly
                initialBalance={{ accountGrantedCredits: 6, accountPurchasedCredits: charged ? 30 : 0, accountUsedCredits: 4, accountRemainingCredits: remaining, totalRemainingCredits: remaining, includedCredits: 6, purchasedCredits: charged ? 30 : 0, usedCredits: 4, remainingCredits: remaining }} />
              <section className="am-card" data-flush="">
                <div className="am-row-between am-card-bar"><AmSectionTitle>충전·사용 내역</AmSectionTitle></div>
                <div className="am-rows" style={{ "--am-rows-columns": "minmax(0, 1.6fr) 190px 96px 80px 96px 150px" } as CSSProperties}>
                  <div className="am-rows-head" aria-hidden="true"><span>내용</span><span>일시</span><span data-align="end">결제금액</span><span data-align="end">크레딧</span><span data-align="end">사용 후 잔여</span><span /></div>
                  {history.map(([name, where, date, price, amount, left]) => (
                    <article key={date} className="am-rows-item">
                      <div className="am-two" data-cell="wide"><b>{name}</b><span>{where}</span></div>
                      <span className="am-date" data-cell="wide">{date}</span>
                      <span className="am-num" data-align="end" data-cell="hide-narrow">{price}</span>
                      <span className={`am-num ${amount < 0 ? "am-minus" : "am-plus"}`} data-align="end">{amount > 0 ? "+" : ""}{amount}개</span>
                      <span className="am-num" data-align="end" data-label="사용 후 잔여">{left}개</span>
                      <div className="am-row-actions">{price ? <><AmPill tone="success">결제 완료</AmPill><AmButton size="sm">상세</AmButton></> : null}</div>
                    </article>
                  ))}
                </div>
              </section>
            </AmScope>
          ) : (
            <AccountInfoSection userId="3f0c2b7e-guide-owner" owner name="리얼말차" accountName="리얼말차" email={EMAIL} avatarUrl={null} providerLabel="이메일" linkedProviderLabels={[]} canLinkKakao createdAt="2026.10.20" lastSignInAt="2027.01.02"
              twoFactorEnabledAt={view === "two-factor" ? "2027.01.02" : null}
              business={{ businessName: "리얼말차", representativeName: "김리얼", registrationNumber: "123-**-***90", businessStatus: "계속사업자", taxType: "일반과세자", verified: true, verificationLabel: "인증 완료", verifiedAt: "2026.10.20" }} businessError={false}
              contact={{ name: "김리얼", phone: "010-0000-0000", email: EMAIL, loadFailed: false }} marketing={{ accepted: false, consentedAt: null, withdrawnAt: null }} deletion={{ hasActiveBusinessSubscription: true, hasAnyMenuSite: true }} />
          )}
        </AccountPageContent>
      </main>
    </>
  );
}
