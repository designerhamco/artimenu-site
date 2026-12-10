import assert from "node:assert/strict";
import test from "node:test";

import { menuColorContrast } from "./menu-interaction-theme";
import { mixPickupColour, resolvePickupBoardTheme } from "./pickup-board-theme";

test("썸머 블루 대기번호판은 메뉴판의 고유 색상과 기본 글꼴을 이어받는다", () => {
  const theme = resolvePickupBoardTheme({ templateKey: "display_menu_a" });

  assert.equal(theme.key, "summer_blue");
  assert.equal(theme.palette.accent, "#007C89");
  assert.equal(theme.palette.accentSoft, "#D7F4F3");
  assert.match(String(theme.typographyStyle["--menu-font-ko"]), /Pretendard/);
  assert.match(String(theme.typographyStyle["--menu-font-en"]), /Alata/);
  assert.equal(theme.fontAssets.length, 2);
});

test("대기번호판은 저장된 메뉴판 글꼴 설정을 정규화해 연동한다", () => {
  const theme = resolvePickupBoardTheme({
    templateKey: "display_menu_a",
    pageSettings: {
      design: {
        koreanFont: "noto-sans-kr",
        englishFont: "outfit",
      },
    },
  });

  assert.match(String(theme.typographyStyle["--menu-font-ko"]), /Noto Sans KR/);
  assert.match(String(theme.typographyStyle["--menu-font-en"]), /Outfit/);
});

test("아직 전용 대기번호 디자인이 없는 템플릿은 안전한 중립 테마를 사용한다", () => {
  const theme = resolvePickupBoardTheme({ templateKey: "future_display_template" });

  assert.equal(theme.key, "neutral");
  assert.equal(theme.templateKey, "future_display_template");
  assert.equal(theme.palette.surface, "#FFFFFF");
});

const BASIC_DINING = ["cafe_design_a", "cafe_mocha_forest_a", "cafe_sunday_line_a", "cafe_van_gogh_a", "cafe_round_focus_a", "fast_food_loop_bagel_a", "restaurant_onue_a", "dining_aube_table_a", "dining_aube_table_b"];

test("베이직·다이닝 대기판은 밝은 공통 바탕에 템플릿 강조색 하나를 쓰고 읽힌다", () => {
  for (const templateKey of BASIC_DINING) {
    const { key, palette } = resolvePickupBoardTheme({ templateKey });
    assert.equal(key, "template", templateKey);
    assert.equal(palette.surface, "#FFFFFF");
    assert.ok(menuColorContrast(palette.accent, "#FFFFFF") >= 4.5, `${templateKey} accent`);
    assert.ok(menuColorContrast(palette.text, palette.accentSoft) >= 4.5, `${templateKey} waiting number`);
    assert.ok(menuColorContrast(palette.mutedText, palette.surface) >= 4.5, `${templateKey} muted`);
  }
  const accent = (templateKey: string) => resolvePickupBoardTheme({ templateKey }).palette.accent;
  assert.equal(accent("cafe_round_focus_a"), "#A42E2E");
  assert.equal(accent("fast_food_loop_bagel_a"), "#4354EF");
  // Light template inks that would vanish on white fall back to the template's main colour.
  assert.equal(accent("cafe_mocha_forest_a"), "#792839");
  assert.equal(accent("dining_aube_table_a"), "#0D172A");
});

test("사장님이 디자인 편집에서 바꾼 주요 색(주문 버튼 색)을 대기판이 따라간다", () => {
  const basic = resolvePickupBoardTheme({ templateKey: "cafe_round_focus_a", pageSettings: { design: { textColors: { category: "#1E5BB8" } } } });
  assert.equal(basic.palette.accent, "#1E5BB8");
  const dining = resolvePickupBoardTheme({ templateKey: "dining_aube_table_a", pageSettings: { design: { textColors: { pageTitle: "#2F6B3A" }, diningTextColorGroupsVersion: 3 } } });
  assert.equal(dining.palette.accent, "#2F6B3A");
  // A saved colour that would not read on the white board is skipped.
  const pale = resolvePickupBoardTheme({ templateKey: "cafe_round_focus_a", pageSettings: { design: { textColors: { category: "#F5E6A8" } } } });
  assert.equal(pale.palette.accent, "#A42E2E");
});

test("기본 디자인 메뉴판은 저장한 색이 없으면 검정 강조색을 쓴다", () => {
  const theme = resolvePickupBoardTheme({ templateKey: "cafe_design_a", settings: { menu_design_id: "basic-first-column" } });
  assert.equal(theme.key, "template");
  assert.equal(theme.palette.accent, "#191C1B");
  assert.equal(mixPickupColour("#000000", "#FFFFFF", 0.5), "#808080");
});
