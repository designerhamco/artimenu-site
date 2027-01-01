"use client";

import { useSyncExternalStore } from "react";

import AmDelegationPaper from "@/components/renewal/AmDelegationPaper";
import { AmButton } from "@/components/renewal/button";
import { readDelegationFormValues, type DelegationFormValues } from "@/lib/delegation-form";

const EMPTY: DelegationFormValues = {};
let cached: DelegationFormValues | null = null;
const read = () => (cached ??= readDelegationFormValues());
const subscribe = () => () => {};

export default function DelegationForm() {
  const value = useSyncExternalStore(subscribe, read, () => EMPTY);
  return (
    <div className="am am-df">
      <div className="am-df-bar">
        <p>비어 있는 칸을 채우고 대표자의 서명이나 도장을 받아 주세요.<br />인쇄 창에서 &lsquo;PDF로 저장&rsquo;을 고르면 파일로 받을 수 있어요.</p>
        <AmButton variant="primary" onClick={() => window.print()}>인쇄 · PDF로 저장</AmButton>
      </div>
      <AmDelegationPaper value={value} />
    </div>
  );
}
