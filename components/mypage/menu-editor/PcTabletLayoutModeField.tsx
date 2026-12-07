"use client";

import { useState } from "react";

import { AmCard } from "@/components/renewal";
import type { PcTabletLayoutMode } from "@/lib/menu-layout-modes";

/*
 * Basic 디자인 tab (2026-12-02): PC·태블릿 배치 moved here from 메뉴판 구성. Saved with the design form as
 * `pc_tablet_layout_mode`.
 * Pictures (2026-12-07): a small slice of a real menu page — store name, category titles and menu rows with prices —
 * so the difference reads like the customer screen. 묶음형 keeps each category in one column (uneven bottoms);
 * 채움형 fills the columns evenly and lets 커피 continue into the next column. Each category keeps a thin colour edge
 * so the continued part is still easy to follow.
 */
type Row = readonly [name: string, price: string];
type Block = { tone: "k" | "d" | "s"; name: string; rows: readonly Row[]; continued?: boolean };

const COFFEE: Row[] = [["아메리카노", "4.5"], ["카페라떼", "5.0"], ["바닐라라떼", "5.5"], ["카푸치노", "5.0"], ["플랫화이트", "5.5"], ["콜드브루", "5.0"], ["아인슈페너", "6.0"]];
const DRINK: Row[] = [["레몬에이드", "5.5"], ["자몽티", "5.5"], ["밀크티", "6.0"]];
const DESSERT: Row[] = [["치즈케이크", "6.5"], ["크루아상", "4.0"], ["스콘", "3.5"], ["마들렌", "3.0"], ["티라미수", "7.0"]];

const GROUPED: Block[][] = [
  [{ tone: "k", name: "커피", rows: COFFEE }],
  [{ tone: "d", name: "음료", rows: DRINK }],
  [{ tone: "s", name: "디저트", rows: DESSERT }],
];
const FILLED: Block[][] = [
  [{ tone: "k", name: "커피", rows: COFFEE.slice(0, 5) }],
  [{ tone: "k", name: "커피", rows: COFFEE.slice(5), continued: true }, { tone: "d", name: "음료", rows: DRINK }],
  [{ tone: "s", name: "디저트", rows: DESSERT }],
];

const OPTIONS: Array<{ value: PcTabletLayoutMode; label: string; hint: string; columns: Block[][]; pro: string; con: string }> = [
  { value: "orderedBalancedFit", label: "묶음형", hint: "카테고리별로 모아서", columns: GROUPED, pro: "한 카테고리는 항상 한 칸 안에 있어 찾기 쉬워요", con: "칸마다 길이가 조금 다를 수 있어요" },
  { value: "orderedFit", label: "채움형", hint: "순서대로 꽉 채워서", columns: FILLED, pro: "칸 길이가 고르게 꽉 차 보여요", con: "카테고리가 다음 칸으로 이어질 수 있어요" },
];

function LayoutPicture({ columns }: { columns: Block[][] }) {
  return (
    <div className="am-layout-pic" aria-hidden="true">
      <div className="am-layout-pic-head">ARTI CAFE</div>
      <div className="am-layout-pic-cols">
        {columns.map((blocks, index) => (
          <div key={index} className="am-layout-col">
            {blocks.map((block, blockIndex) => (
              <div key={blockIndex} className="am-layout-cat" data-tone={block.tone} data-continued={block.continued || undefined}>
                {!block.continued && <span className="am-layout-cat-name">{block.name}</span>}
                {block.rows.map(([name, price]) => (
                  <span key={name} className="am-layout-row"><span>{name}</span><span>{price}</span></span>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PcTabletLayoutModeField({ initial, disabled = false }: { initial: PcTabletLayoutMode; disabled?: boolean }) {
  const [mode, setMode] = useState<PcTabletLayoutMode>(initial);
  return (
    <AmCard title="PC·태블릿 배치" collapsible help="PC와 태블릿 화면에서 메뉴를 여러 칸으로 나눠 배치하는 방식이에요." data-am-layout-mode="">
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
