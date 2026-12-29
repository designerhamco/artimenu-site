import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

// menu_floor_plans has no point_kind column. plpgsql resolves every field of one expression before it runs, so the
// shared guard may read new.point_kind only inside a branch that menu_floor_plans never enters.
test("the latest floor guard reads point_kind only inside the menu_tables branch", () => {
  const dir = "supabase/migrations";
  const latest = readdirSync(dir).sort().reverse()
    .map(name => readFileSync(`${dir}/${name}`, "utf8"))
    .find(sql => sql.includes("function private.guard_floor_layout_write()"));
  assert.ok(latest);
  const body = latest.slice(latest.indexOf("function private.guard_floor_layout_write()"));
  assert.doesNotMatch(body, /tg_table_name = 'menu_tables' and new\.point_kind/);
  assert.match(body, /if tg_table_name = 'menu_tables' then\s+(--[^\n]*\n\s+)?if new\.point_kind = 'counter' then/);
});
