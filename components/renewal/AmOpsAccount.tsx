"use client";

import { useEffect, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/app/components/ui/popover";
import AccountMenuPanel from "@/components/account/AccountMenuPanel";
import ProfileAvatar from "@/components/account/ProfileAvatar";
import type { NavigationAccount } from "@/lib/site-navigation";

/**
 * Profile button at the right end of the store operations top bar (2026-12-13): the work screen has no site header,
 * so the account menu (내 메뉴판, 결제, 로그아웃…) plus 알림 내역 and 아티메뉴 홈 open from here.
 */
export default function AmOpsAccount({ userId, email, name, avatarUrl, owner: ownerHint }: { userId: string; email: string; name: string | null; avatarUrl: string | null; owner: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<{ account: NavigationAccount | null; failed: boolean } | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!open || state) return;
    const controller = new AbortController();
    fetch("/api/account/navigation", { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        const result = response.ok ? await response.json() as { account: NavigationAccount | null } : { account: null };
        setState({ account: result.account, failed: !response.ok });
      })
      .catch(() => { if (!controller.signal.aborted) setState({ account: null, failed: true }); });
    return () => controller.abort();
  }, [open, state, version]);
  const account: NavigationAccount = state?.account ? { ...state.account, avatarUrl } : { name, email, role: null, avatarUrl };
  const owner = account.role ? account.role !== "직원" : ownerHint;
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild>
      <button type="button" className="am-ops-account" aria-label="프로필 · 계정 메뉴">
        <ProfileAvatar userId={userId} imageUrl={avatarUrl} name={account.name} email={account.email} owner={owner} />
      </button>
    </PopoverTrigger>
    <PopoverContent align="end" sideOffset={10} collisionPadding={16} className="site-account-popover" aria-label="계정 메뉴">
      <AccountMenuPanel userId={userId} account={account} loading={!state} failed={Boolean(state?.failed)}
        retry={() => { setState(null); setVersion(value => value + 1); }} close={() => setOpen(false)}
        extraLinks={[{ href: "/mypage?tab=notifications", label: "알림 내역" }, { href: "/", label: "아티메뉴 홈" }]} />
    </PopoverContent>
  </Popover>;
}
