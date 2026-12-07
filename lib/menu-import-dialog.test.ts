import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("메뉴 가져오기는 편집 화면의 창 하나에서만 하고, 카드는 연결된 메뉴판에만 보기·해제 아이콘을 둔다", () => {
  const actions = read("../app/mypage/menus/[menuId]/import/actions.ts");
  assert.match(actions, /if \(intent === "import"\) return importMenuContent\(menuSiteId, formData\);/);
  assert.doesNotMatch(actions, /intent === "connect"/);
  // Every import runs the same ownership, draft, edit-access and existing-link checks.
  assert.match(actions, /canImportIntoMenuCatalogTarget\(target\.status\)/);
  assert.match(actions, /if \(!accessState\?\.canEdit\)/);

  const page = read("../app/mypage/menus/[menuId]/import/page.tsx");
  assert.match(page, /redirect\(`\/mypage\/menus\/\$\{encodeURIComponent\(menuId\)\}\/edit\?import=1`\)/);

  const card = read("../components/mypage/MenuConnectionDialog.tsx");
  assert.match(card, /if \(!open && !linked\) return null;/);
  assert.doesNotMatch(card, /canConnect|sourceOptions/);
  const mypage = read("../app/mypage/page.tsx");
  assert.match(mypage, /menuConnectionsAvailable && connections\.length \? \(\s*<MenuConnectionDialog/);

  const editor = read("../app/mypage/menus/[menuId]/edit/page.tsx");
  assert.match(editor, /importMenu=\{menuImportDialog \? \{ dialog: "menu-import" \}/);
  assert.match(editor, /<MenuImportDialogHost /);

  const dialog = read("../components/mypage/MenuImportDialog.tsx");
  assert.match(dialog, /<b>원본과 함께 바뀌기<\/b>/);
  assert.match(dialog, /<b>한 번만 복사하기<\/b>/);
  assert.match(dialog, /공개 중인 메뉴판에는 가져올 수 없어요/);
  assert.match(dialog, /가져올 다른 메뉴판이 없어요/);
});

test("가져오기 창의 원본 목록은 보관·다른 메뉴판을 받는 중인 메뉴판을 빼고, 공개 중이면 잠금 상태를 연다", () => {
  const loader = read("./server/menu-import-dialog.ts");
  assert.match(loader, /site\.id !== input\.menuSiteId && site\.status !== "archived" && !receiving\.has\(site\.id\)/);
  assert.match(loader, /if \(!canImportIntoMenuCatalogTarget\(input\.status\)\)/);
  // A linked menu opens the connection view before the published lock.
  assert.ok(loader.indexOf('kind: "linked-target"') < loader.indexOf('kind: "published"'));
  assert.ok(loader.indexOf('kind: "linked-source"') < loader.indexOf('kind: "published"'));
});
