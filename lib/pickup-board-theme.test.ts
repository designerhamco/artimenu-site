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

test("베이직·다이닝 대기판은 템플릿 고유 색을 쓰고 큰 번호·글자가 읽힌다", () => {
  for (const templateKey of BASIC_DINING) {
    const theme = resolvePickupBoardTheme({ templateKey });
    const { palette } = theme;
    assert.equal(theme.key, "template", templateKey);
    assert.ok(menuColorContrast(palette.text, palette.surface) >= 4.5, `${templateKey} text`);
    assert.ok(menuColorContrast(palette.text, palette.canvas) >= 4.5, `${templateKey} title`);
    assert.ok(menuColorContrast(palette.text, palette.accentSoft) >= 4.5, `${templateKey} waiting number`);
    assert.ok(menuColorContrast(palette.inverseText, palette.accent) >= 4.5, `${templateKey} ready copy`);
    assert.ok(menuColorContrast(palette.accent, palette.surface) >= 3, `${templateKey} ready number`);
    assert.ok(menuColorContrast(palette.mutedText, palette.surface) >= 3, `${templateKey} muted`);
  }
  assert.equal(resolvePickupBoardTheme({ templateKey: "cafe_round_focus_a" }).palette.accent, "#A42E2E");
  assert.equal(resolvePickupBoardTheme({ templateKey: "dining_aube_table_a" }).palette.accent, "#C5A165");
});

test("기본 디자인(중립) 메뉴판은 중립 대기판을 유지한다", () => {
  const theme = resolvePickupBoardTheme({ templateKey: "cafe_design_a", settings: { menu_design_id: "basic-first-column" } });
  assert.equal(theme.key, "neutral");
  assert.equal(mixPickupColour("#000000", "#FFFFFF", 0.5), "#808080");
});
