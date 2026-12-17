"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowUpRight, ChevronRight } from "@/app/components/ui/site-arrow";
import AmDialog from "./AmDialog";

export type AmOpsFavoriteOption = { key: string; label: string; href: string; icon: ReactNode; newWindow?: boolean };

export const OPS_FAVORITES_LIMIT = 4;
// 주방 화면 left the defaults: it is already in the top menu and the 요약 head (2026-12-14 요약 검토). 매출 takes its place,
// and 주방 화면 stays as a fallback for people who cannot see 매출. Choices someone already saved are kept as they are.
export const OPS_FAVORITES_DEFAULT = ["soldout", "edit", "sales", "qr", "kitchen"] as const;
const STORAGE_KEY = "artimenu:ops-favorites";
const EVENT = "artimenu:ops-favorites";

function read(): string[] | null {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
    return Array.isArray(value) && value.every(item => typeof item === "string") ? value.slice(0, OPS_FAVORITES_LIMIT) : null;
  } catch {
    return null;
  }
}
function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(EVENT, callback); window.removeEventListener("storage", callback); };
}
const snapshot = () => window.localStorage.getItem(STORAGE_KEY) ?? "";

/**
 * 자주 찾는 메뉴 (renewal C, OpsDashC D1 / D1-2): four shortcuts on the dashboard, chosen by the owner from the options
 * this person may open, in the order picked. Saved in this browser only; never reordered by use.
 */
export default function AmOpsFavorites({ options }: { options: AmOpsFavoriteOption[] }) {
  const stored = useSyncExternalStore(subscribe, snapshot, () => "");
  const saved = stored ? read() : null;
  const keys = saved ? saved.filter(key => options.some(option => option.key === key))
    : OPS_FAVORITES_DEFAULT.filter(key => options.some(option => option.key === key)).slice(0, OPS_FAVORITES_LIMIT);
  const shown = keys.map(key => options.find(option => option.key === key)!);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>(keys);

  const save = (next: string[] | null) => {
    try {
      if (next) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      else window.localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new Event(EVENT));
    } catch { /* storage blocked: keep the defaults */ }
    setOpen(false);
  };
  const toggle = (key: string) => setDraft(current => current.includes(key) ? current.filter(item => item !== key)
    : current.length >= OPS_FAVORITES_LIMIT ? current : [...current, key]);
  if (!options.length) return null;

  return <section className="am-sm-quick" aria-labelledby="am-sm-quick-title">
    <div className="am-sm-quick-head">
      <h2 id="am-sm-quick-title">자주 찾는 메뉴</h2>
      <button type="button" className="am-sm-quick-edit" onClick={() => { setDraft(keys); setOpen(true); }}>바꾸기</button>
    </div>
    {shown.length ? <ul className="am-sm-quick-grid">
      {shown.map(option => <li key={option.key}>
        <Link href={option.href} {...(option.newWindow ? { target: "_blank", rel: "noopener" } : {})} className="am-sm-quick-link">
          <span className="am-sm-quick-icon" aria-hidden="true">{option.icon}</span>
          <span className="am-sm-quick-label">{option.label}{option.newWindow ? <span className="sr-only"> (새 창)</span> : null}</span>
          {option.newWindow ? <ArrowUpRight className="am-sm-quick-end" aria-hidden="true" /> : <ChevronRight className="am-sm-quick-end" aria-hidden="true" />}
        </Link>
      </li>)}
    </ul> : <p className="am-sm-quick-empty">‘바꾸기’를 눌러 자주 쓰는 기능을 골라 주세요.</p>}

    <AmDialog open={open} onOpenChange={setOpen} surface="ops" title="자주 찾는 메뉴" subtitle={`${OPS_FAVORITES_LIMIT}개까지 · ${draft.length} / ${OPS_FAVORITES_LIMIT}`} size="sm"
      footer={<>
        <button type="button" className="am-btn" onClick={() => save(null)}>기본으로</button>
        <button type="button" className="am-btn am-btn-primary" onClick={() => save(draft)}>저장</button>
      </>}>
      <div className="am-sm-pick" role="group" aria-label="고를 기능">
        {options.map(option => {
          const checked = draft.includes(option.key), full = !checked && draft.length >= OPS_FAVORITES_LIMIT;
          return <label key={option.key} className="am-sm-pick-item" data-checked={checked || undefined} data-disabled={full || undefined}>
            <input type="checkbox" checked={checked} disabled={full} onChange={() => toggle(option.key)} />
            <span>{option.label}</span>
            {checked ? <small>{draft.indexOf(option.key) + 1}</small> : null}
          </label>;
        })}
      </div>
      <p className="am-sm-pick-note">이 브라우저에만 저장돼요. 고른 순서대로 놓여요. {OPS_FAVORITES_LIMIT}개를 다 고르면 하나를 빼야 다른 걸 고를 수 있어요.</p>
    </AmDialog>
  </section>;
}
