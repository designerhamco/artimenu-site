"use client";
import type { ReactNode } from "react";
import { AmOpsSettingsLinks, type AmOpsSettingsLink } from "@/components/renewal/AmOpsSettingsNav";
import AmOpsSettingsTabs from "@/components/renewal/AmOpsSettingsTabs";
import { ORDER_SETTINGS_CATEGORIES, type OrderSettingsCategory } from "./operation-settings-links";

/**
 * 주문 설정 분류, store-operations renewal C (OpsSubC2 section 08): the settings list on the left (주문 받는 방식 ·
 * 알림 · 소리 · 인쇄 · 조리완료 알림톡 as vertical tabs, then links to 호출 설정 / 호출 항목). The three panels stay mounted,
 * so unsaved edits survive switching, as before.
 */
export default function OrderSettingsCategories({
  payment,
  notifications,
  print,
  ready,
  online,
  onlineMeta,
  initialCategory = "payment",
  callLinks = [],
}: {
  payment: ReactNode;
  notifications: ReactNode;
  print?: ReactNode;
  ready: ReactNode;
  /** 온라인 결제 (사장님만): 없으면 목록에서 빠진다. */
  online?: ReactNode;
  onlineMeta?: string;
  initialCategory?: OrderSettingsCategory;
  callLinks?: AmOpsSettingsLink[];
}) {
  const panels: Record<OrderSettingsCategory, ReactNode> = { payment, notifications, print, ready, online };
  const items = ORDER_SETTINGS_CATEGORIES.filter(item => (item.value !== "print" || print) && (item.value !== "online" || online));
  return <AmOpsSettingsTabs label="주문 설정 분류" initial={items.some(item => item.value === initialCategory) ? initialCategory : "payment"}
    tabs={items.map(item => ({ ...item, meta: item.value === "online" ? onlineMeta : item.meta, panel: panels[item.value] }))}
    after={<AmOpsSettingsLinks label="호출 설정" items={callLinks} />} />;
}
