"use client";

import { useState } from "react";
import AmDialog from "@/components/renewal/AmDialog";
import { amButtonClass } from "@/components/renewal";
import { Bell, Lock } from "@/app/components/ui/site-icon";
import { ChevronDown, RefreshCw } from "@/app/components/ui/site-arrow";
import { detectOperationalBrowser, type OperationalBrowser } from "@/lib/operational-sound";

const BROWSERS: Array<[OperationalBrowser, string]> = [["chrome", "크롬"], ["edge", "엣지"], ["safari", "사파리"], ["samsung", "삼성 인터넷"]];
const STEPS: Record<OperationalBrowser, [string, string][]> = {
  chrome: [
    ["주소창 왼쪽 아이콘을 눌러요", "주소 앞의 조절 아이콘이에요."],
    ["‘알림’을 ‘허용’으로 바꿔요", "목록에 없으면 ‘사이트 설정’에서 바꿔요."],
  ],
  edge: [
    ["주소창 왼쪽 자물쇠 아이콘을 눌러요", "‘이 사이트에 대한 권한’을 열어요."],
    ["‘알림’을 ‘허용’으로 바꿔요", ""],
  ],
  safari: [
    ["메뉴에서 Safari › 설정을 열어요", "‘웹 사이트’ 탭의 ‘알림’을 골라요."],
    ["이 사이트를 ‘허용’으로 바꿔요", ""],
  ],
  samsung: [
    ["메뉴(≡) › 설정 › 사이트 및 다운로드를 열어요", "‘알림’을 골라요."],
    ["이 사이트를 ‘허용’으로 바꿔요", ""],
  ],
};

/**
 * 켜는 방법 (store-operations renewal C, 알림 · 소리 15-4): once a browser blocks notifications the app cannot ask
 * again, so this shows the steps for the chosen browser, then 새로고침.
 */
export default function OperationalNotifyGuide({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [browser, setBrowser] = useState<OperationalBrowser | null>(null);
  const current = browser ?? (typeof navigator === "undefined" ? "chrome" : detectOperationalBrowser(navigator.userAgent));
  const steps = [...STEPS[current], ["이 화면을 새로고침해요", "상태가 ‘켜짐’으로 바뀌면 끝이에요."] as [string, string]];
  // Chrome and Edge change it from the address bar, so they get the two small pictures of the canvas (15-4).
  const addressBar = current === "chrome" || current === "edge";
  const host = typeof window === "undefined" ? "artimenu-site.vercel.app" : window.location.host;
  return <AmDialog open={open} onOpenChange={onOpenChange} title="알림 켜는 방법" size="lg" surface="ops"
    footer={<>
      <button type="button" className={amButtonClass({ variant: "outline" })} onClick={() => onOpenChange(false)}>닫기</button>
      <button type="button" className={amButtonClass({ variant: "primary" })} onClick={() => window.location.reload()}><RefreshCw aria-hidden="true" />새로고침</button>
    </>}>
    <div className="am-pp-steps">
      <div className="am-segment" role="group" aria-label="브라우저">
        {BROWSERS.map(([key, label]) => <button key={key} type="button" aria-pressed={current === key} onClick={() => setBrowser(key)}>{label}</button>)}
      </div>
      <ol>
        {steps.map(([title, note], index) => <li key={title}><span aria-hidden="true">{index + 1}</span><div><b>{title}</b>
          {addressBar && index === 0 ? <div className="am-pp-ntpic" aria-hidden="true"><span><i><Lock /></i>{host}</span></div> : null}
          {addressBar && index === 1 ? <div className="am-pp-ntpop" aria-hidden="true"><Bell />알림<span>허용 <ChevronDown /></span></div> : null}
          {note ? <p>{note}</p> : null}</div></li>)}
      </ol>
    </div>
  </AmDialog>;
}
