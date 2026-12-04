"use client";

import { useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { Minus, Plus } from "@/app/components/ui/site-icon";
import { ChevronRight } from "@/app/components/ui/site-arrow";
import { NotificationBellIcon } from "@/app/components/ui/notification-bell-icon";
import { Badge } from "@/app/components/ui/badge";
import { Button } from "@/app/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/app/components/ui/collapsible";
import { LoadingState } from "@/app/components/ui/loading-state";
import { signOutAction } from "@/app/auth/actions";
import { NewWindowIndicator } from "@/app/components/ui/new-window-indicator";
import { SITE_NAV_ITEMS, isSiteNavItemActive, type NavigationAccount } from "@/lib/site-navigation";
import { SITE_SUPPORT_LINKS, isSupportLinkActive } from "@/lib/site-support-navigation";
import { formatNotificationBadgeCount } from "@/lib/notification-display-policy";
import styles from "@/app/components/layout/Navbar.module.css";
import ServiceHomeLink from "./ServiceHomeLink";
import HomeStartLink from "./HomeStartLink";
import ProfileAvatar from "@/components/account/ProfileAvatar";
import SiteNavigationLabel from "./SiteNavigationLabel";

export default function MobileSiteMenu({ pathname, activeSection = null, authenticated, loading, account, userId, accountLoading = false, showOperations, unreadCount, close, onNotifications, closeButton, signOutControl }: {
  pathname: string; activeSection?: string | null; authenticated: boolean; loading: boolean; account: NavigationAccount | null;
  userId?: string | null; accountLoading?: boolean; showOperations: boolean; unreadCount: number; close: () => void; onNotifications: () => void; closeButton: ReactNode; signOutControl?: ReactNode;
}) {
  const [supportOpen, setSupportOpen] = useState(false);
  const supportId = useId();
  return <>
    <div className={`site-container ${styles.drawerHeader}`}>
      <HomeStartLink onClick={close} className={styles.wordmark}>ArtiMenu</HomeStartLink>
      <div className={styles.drawerHeaderActions}>
        {authenticated && !loading ? <button type="button" onClick={onNotifications} aria-haspopup="dialog" data-site-menu-notification-trigger className="site-button site-button-icon site-button-ghost" aria-label={unreadCount ? `알림, 읽지 않음 ${formatNotificationBadgeCount(unreadCount)}개` : "알림"}><NotificationBellIcon unreadCount={unreadCount} indicator="dot" /></button> : null}
        {closeButton}
      </div>
    </div>
    <div className={styles.drawerBody}>
      <section className={styles.drawerAccount} aria-label="계정 정보">
        {loading ? <LoadingState label="계정 확인 중입니다." inline /> : authenticated ? <>
          <div className={styles.drawerAccountHeading}>{userId ? <Link href="/mypage?tab=account" onClick={close} className="site-profile-link" aria-label="프로필 · 회원정보 수정"><ProfileAvatar userId={userId} imageUrl={account?.avatarUrl} name={account?.name} email={account?.email} size="identity" /></Link> : null}<Link href="/mypage?tab=account" onClick={close} className={styles.drawerAccountLink}>
            <div className={styles.drawerAccountName}>
            <span className="type-menu-title">{account?.name || "내 계정"}</span>
            {account?.role ? <Badge>{account.role}</Badge> : null}
            </div>
            <span className={styles.drawerEmail}>{account?.email}</span>
          </Link>
          </div>
          {accountLoading ? <LoadingState label="계정 정보를 확인 중입니다." inline /> : null}
          <div className={styles.drawerAccountLinks}>
            <Link href="/mypage" onClick={close} className="site-button site-button-outline" data-outline-contrast="strong">내 메뉴판</Link>
            {showOperations ? <Link href="/mypage/operations" target="_blank" rel="noopener noreferrer" onClick={close} className="site-button site-button-outline">매장 운영 <NewWindowIndicator showIcon={false} /></Link> : null}
          </div>
        </> : <div className={styles.drawerGuest}><p className="type-body-sm">로그인하고 매장 메뉴판을 관리하세요.</p><div className={styles.drawerAccountLinks}><Link href="/sign-in" onClick={close} className="site-button site-button-outline">로그인</Link><Link href="/sign-up" onClick={close} className="site-button site-button-outline">회원가입</Link></div></div>}
      </section>
      <nav aria-label="모바일 공식 사이트 메뉴" className={styles.drawerNavigation}>
        {SITE_NAV_ITEMS.map(item => item.path === "/faq" ? <Collapsible key={item.path} open={supportOpen} onOpenChange={setSupportOpen}>
          <CollapsibleTrigger asChild><button type="button" className={styles.drawerNavLink} data-active={isSiteNavItemActive(item, pathname) || undefined} aria-controls={supportId}>고객센터{supportOpen ? <Minus size={20} aria-hidden="true" /> : <Plus size={20} aria-hidden="true" />}</button></CollapsibleTrigger>
          <CollapsibleContent id={supportId}><div className={styles.drawerSupportNavigation}>{SITE_SUPPORT_LINKS.map(link => <Link key={link.href} href={link.href} onClick={close} aria-current={isSupportLinkActive(link.href, pathname) ? "page" : undefined} className={styles.drawerSupportLink}>{link.label}</Link>)}</div></CollapsibleContent>
        </Collapsible> : <ServiceHomeLink key={item.path} href={item.path} instant onClick={close} className={styles.drawerNavLink} aria-current={isSiteNavItemActive(item, pathname, activeSection) ? item.sectionId ? "location" : "page" : undefined} data-active={isSiteNavItemActive(item, pathname, activeSection) || undefined}><SiteNavigationLabel item={item} /><ChevronRight size={20} aria-hidden="true" /></ServiceHomeLink>)}
      </nav>
      <div className={styles.drawerFooter}>
        <div className={styles.drawerSupportLinks}><Link href="/mypage/inquiries" onClick={close}>1:1 문의</Link><Link href="/support/chat" onClick={close}>채팅상담</Link>{authenticated && !loading ? signOutControl ?? <form action={signOutAction}><Button type="submit" variant="link" data-purpose="navigation">로그아웃</Button></form> : null}</div>
      </div>
    </div>
  </>;
}
