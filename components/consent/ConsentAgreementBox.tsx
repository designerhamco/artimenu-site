"use client";

import { useEffect, type ReactNode } from "react";

export type ConsentAgreementItem = {
  key: string;
  label: string;
  required?: boolean;
  detailTitle: string;
  detail: ReactNode;
  href?: string;
};

type ConsentAgreementBoxProps<T extends string> = {
  title?: string;
  values: Record<T, boolean>;
  items: readonly ConsentAgreementItem[];
  activeKey: T | null;
  onChange: (key: T, checked: boolean) => void;
  onToggleAll: (checked: boolean) => void;
  onOpen: (key: T) => void;
  onClose: () => void;
};

export function ConsentAgreementBox<T extends string>({
  title = "동의 및 안내",
  values,
  items,
  activeKey,
  onChange,
  onToggleAll,
  onOpen,
  onClose,
}: ConsentAgreementBoxProps<T>) {
  const allChecked = items.every((item) => values[item.key as T]);
  const activeItem = items.find((item) => item.key === activeKey);

  useEffect(() => {
    if (!activeKey) return;

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [activeKey, onClose]);

  return (
    <>
      <div className="site-consent-surface">
        {title ? <p className="site-consent-title text-copy font-medium text-zinc-700">{title}</p> : null}

        <label className="site-consent-all flex min-h-9 cursor-pointer items-center gap-3 text-copy font-medium text-zinc-900">
          <input
            type="checkbox"
            checked={allChecked}
            onChange={(event) => onToggleAll(event.target.checked)}
            className="h-4 w-4 shrink-0 rounded border-zinc-300 accent-zinc-950"
          />
          <span>전체 동의</span>
        </label>

        {items.map((item) => {
          const key = item.key as T;

          return (
            <div key={item.key} className="site-consent-row flex min-h-9 items-center justify-between gap-3">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-copy font-medium text-zinc-800">
                <input
                  name={item.key}
                  type="checkbox"
                  checked={values[key]}
                  required={item.required}
                  onChange={(event) => onChange(key, event.target.checked)}
                  className="h-4 w-4 shrink-0 rounded border-zinc-300 accent-zinc-950"
                />
                <span className="break-keep"><ConsentLabel label={item.label} /></span>
              </label>
              <button
                type="button"
                onClick={() => onOpen(key)}
                className="site-button site-button-link site-consent-detail shrink-0"
              >
                보기
              </button>
            </div>
          );
        })}
      </div>

      {activeItem ? (
        <div className="site-dialog-overlay fixed inset-0 z-[100] flex items-end justify-center p-0 md:items-center md:p-6" onClick={onClose}>
          <section
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.detailTitle}
            className="site-dialog site-dialog-panel site-dialog-sheet max-h-[86vh] w-full text-zinc-950 md:max-w-3xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="border-b border-zinc-100 p-6">
              <div className="flex items-start justify-between gap-4">
                <h3 className="type-subsection-title break-keep">{activeItem.detailTitle}</h3>
                <button type="button" onClick={onClose} className="site-button site-button-outline">
                  닫기
                </button>
              </div>
            </div>
            <div className="max-h-[56vh] overflow-y-auto p-6 text-copy font-normal leading-relaxed text-zinc-600">
              {activeItem.detail}
            </div>
            <div className="border-t border-zinc-100 p-6">
              <button type="button" onClick={onClose} className="site-button site-button-primary">
                확인
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}

/** "[필수] …" / "[선택] …" labels show their tag in its own colour (sheet ⑥); other labels stay as written. */
function ConsentLabel({ label }: { label: string }) {
  const match = /^\[(필수|선택)\]\s*(.*)$/.exec(label);
  if (!match) return <>{label}</>;
  return <><span className="site-consent-tag" data-required={match[1] === "필수" || undefined}>[{match[1]}]</span>{match[2]}</>;
}

export function ConsentDetailText({ children }: { children: ReactNode }) {
  return <div className="space-y-3 break-keep">{children}</div>;
}
