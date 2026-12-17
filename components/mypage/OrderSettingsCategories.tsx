"use client";
import type { ReactNode } from "react";
import { AmOpsSettingsLinks, type AmOpsSettingsLink } from "@/components/renewal/AmOpsSettingsNav";
import AmOpsSettingsTabs from "@/components/renewal/AmOpsSettingsTabs";
import { ORDER_SETTINGS_CATEGORIES, type OrderSettingsCategory } from "./operation-settings-links";

/**
 * 주문 설정 분류 (store-operations editorial, 2026-12-17): 주문 · 결제 · 알림톡 · 이 기기 as vertical tabs, then a link
 * to 호출. Every panel stays mounted, so unsaved edits survive switching. 주문 and 결제 share one form (the 주문 panel
 * also shows on 결제, displaying only its 결제 part), so one save bar saves both.
 */
export default function OrderSettingsCategories({
  payment,
  pay,
  notifications,
  ready,
  payMeta,
  initialCategory = "payment",
  callLinks = [],
}: {
  payment: ReactNode;
  /** 결제 tab content after the shared 결제 방식 card: 선결제 (owner) and 카드 단말기 (준비 중). */
  pay: ReactNode;
  notifications: ReactNode;
  ready: ReactNode;
  payMeta?: string;
  initialCategory?: OrderSettingsCategory;
  callLinks?: AmOpsSettingsLink[];
}) {
  const panels: Record<OrderSettingsCategory, ReactNode> = { payment, pay, notifications, ready };
  const items = ORDER_SETTINGS_CATEGORIES.filter(item => item.value !== "notifications" || notifications);
  return <AmOpsSettingsTabs label="주문 설정 분류" initial={items.some(item => item.value === initialCategory) ? initialCategory : "payment"}
    shared={{ panel: "payment", with: ["pay"] }}
    tabs={items.map(item => ({ ...item, meta: item.value === "pay" ? payMeta : item.meta, panel: panels[item.value] }))}
    after={<AmOpsSettingsLinks label="호출 설정" items={callLinks} />} />;
}
