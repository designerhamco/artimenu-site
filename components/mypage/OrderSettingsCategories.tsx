"use client";
import { useId, useState, type ReactNode } from "react";
import { Bell, CreditCard, MessageCircle } from "@/app/components/ui/site-icon";
import AmSegmentTabs from "@/components/renewal/AmSegmentTabs";

type Category = "payment" | "notifications" | "ready";
const CATEGORIES: Array<{ value: Category; label: string; icon: ReactNode }> = [
  { value: "payment", label: "결제 방식", icon: <CreditCard aria-hidden="true" /> },
  { value: "notifications", label: "주문 알림", icon: <Bell aria-hidden="true" /> },
  { value: "ready", label: "조리완료 알림톡", icon: <MessageCircle aria-hidden="true" /> },
];

/** 주문 설정 분류 as the renewal box segment; the three panels stay mounted. */
export default function OrderSettingsCategories({
  payment,
  notifications,
  ready,
  initialCategory = "payment",
}: {
  payment: ReactNode;
  notifications: ReactNode;
  ready: ReactNode;
  initialCategory?: Category;
}) {
  const [category, setCategory] = useState<Category>(initialCategory);
  const id = useId();
  const panels: Record<Category, ReactNode> = { payment, notifications, ready };
  return <div className="am-ops-page">
    <AmSegmentTabs label="주문 설정 분류" idBase={id} value={category} onChange={setCategory} items={CATEGORIES} className="am-ops-category" />
    {CATEGORIES.map(item => <div key={item.value} id={`${id}-panel-${item.value}`} role="tabpanel" aria-labelledby={`${id}-tab-${item.value}`} hidden={category !== item.value}>
      {panels[item.value]}
    </div>)}
  </div>;
}
