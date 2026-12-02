"use client";

import { useState } from "react";

import { AmCard } from "@/components/renewal";
import type { PcTabletLayoutMode } from "@/lib/menu-layout-modes";

/*
 * Basic 디자인 tab (2026-12-02): PC·태블릿 배치 moved here from 메뉴판 구성. Saved with the design form as
 * `pc_tablet_layout_mode`. The pictures use three colour-coded categories so the difference reads at a glance:
 * 묶음형 keeps every category inside one column, 채움형 fills columns evenly and lets a category continue.
 */
type Block = { tone: "k" | "d" | "s"; name: string; rows: number; continued?: boolean; more?: boolean };

const GROUPED: Block[][] = [
  [{ tone: "k", name: "커피", rows: 7 }],
  [{ tone: "d", name: "음료", rows: 3 }],
  [{ tone: "s", name: "디저트", rows: 5 }],
];
const FILLED: Block[][] = [
  [{ tone: "k", name: "커피", rows: 5, more: true }],
  [{ tone: "k", name: "커피", rows: 2, continued: true }, { tone: "d", name: "음료", rows: 2, more: true }],
  [{ tone: "d", name: "음료", rows: 1, continued: true }, { tone: "s", name: "디저트", rows: 4 }],
];

const OPTIONS: Array<{ value: PcTabletLayoutMode; label: string; hint: string; columns: Block[][]; pro: string; con: string }> = [
  { value: "orderedBalancedFit", label: "묶음형", hint: "카테고리별로 모아서", columns: GROUPED, pro: "한 카테고리는 항상 한 칸 안에 있어 찾기 쉬워요", con: "칸마다 길이가 조금 다를 수 있어요" },
  { value: "orderedFit", label: "채움형", hint: "순서대로 꽉 채워서", columns: FILLED, pro: "칸 길이가 고르게 꽉 차 보여요", con: "카테고리가 다음 칸으로 이어질 수 있어요" },
];

function LayoutPicture({ columns }: { columns: Block[][] }) {
  return (
    <div className="am-layout-pic" aria-hidden="true">
      {columns.map((blocks, index) => (
        <div key={index} className="am-layout-col">
          {blocks.map((block, blockIndex) => (
            <div key={blockIndex} className="am-layout-cat" data-tone={block.tone} data-continued={block.continued || undefined}>
              <span className="am-layout-cat-name">{block.continued ? `↳ ${block.name} (이어짐)` : block.name}</span>
              {Array.from({ length: block.rows }, (_, row) => <i key={row} />)}
              {block.more && <span className="am-layout-cat-more">다음 칸으로 →</span>}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function PcTabletLayoutModeField({ initial, disabled = false }: { initial: PcTabletLayoutMode; disabled?: boolean }) {
  const [mode, setMode] = useState<PcTabletLayoutMode>(initial);
  return (
    <AmCard title="PC·태블릿 배치" audience="customer" help="PC와 태블릿 화면에서 메뉴를 여러 칸으로 나눠 배치하는 방식이에요." data-am-layout-mode="">
      <input type="hidden" name="pc_tablet_layout_mode" value={mode} />
      <div className="am-layout-options" role="radiogroup" aria-label="PC·태블릿 배치">
        {OPTIONS.map(option => (
          <button key={option.value} type="button" role="radio" aria-checked={mode === option.value} disabled={disabled}
            className="am-layout-option" onClick={() => setMode(option.value)}>
            <span className="am-layout-option-title"><span className="am-radio" aria-hidden="true" />{option.label}<span className="am-layout-option-hint">{option.hint}</span></span>
            <LayoutPicture columns={option.columns} />
            <ul className="am-layout-pros">
              <li>{option.pro}</li>
              <li data-tone="con">{option.con}</li>
            </ul>
          </button>
        ))}
      </div>
      <p className="am-caption">모바일은 항상 등록 순서대로 한 줄로 보여요.</p>
    </AmCard>
  );
}
