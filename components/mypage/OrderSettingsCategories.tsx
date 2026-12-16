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
  kitchen,
  ready,
  online,
  onlineMeta,
  postpay,
  initialCategory = "payment",
  callLinks = [],
}: {
  payment: ReactNode;
  notifications: ReactNode;
  print?: ReactNode;
  /** 설정 › 주방 (조리 담당 배정, 2026-12-16). */
  kitchen?: ReactNode;
  ready: ReactNode;
  /** 선결제 설정 (사장님만): 없으면 목록에서 빠진다. */
  online?: ReactNode;
  onlineMeta?: string;
  /** 후결제 설정 (카드 리더기 · POS, 준비 중). */
  postpay?: ReactNode;
  initialCategory?: OrderSettingsCategory;
  callLinks?: AmOpsSettingsLink[];
}) {
  const panels: Record<OrderSettingsCategory, ReactNode> = { payment, notifications, print, kitchen, ready, online, postpay };
  const items = ORDER_SETTINGS_CATEGORIES.filter(item => (item.value !== "print" || print) && (item.value !== "kitchen" || kitchen) && (item.value !== "online" || online) && (item.value !== "postpay" || postpay));
  return <AmOpsSettingsTabs label="주문 설정 분류" initial={items.some(item => item.value === initialCategory) ? initialCategory : "payment"}
    tabs={items.map(item => ({ ...item, meta: item.value === "online" ? onlineMeta : item.meta, panel: panels[item.value] }))}
    after={<AmOpsSettingsLinks label="호출 설정" items={callLinks} />} />;
}
