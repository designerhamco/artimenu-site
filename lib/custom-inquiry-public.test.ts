import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("anyone can open the custom inquiry page; only sending needs an account", () => {
  assert.doesNotMatch(read("app/apply/custom/page.tsx"), /redirect\(/);
  const action = read("app/apply/actions.ts").split("export async function createConsultingApplyAction")[1];
  const guard = action.indexOf("if (!user) {");
  assert.ok(guard > 0 && guard < action.indexOf('.from("inquiries").insert'));
  assert.match(action, /redirect\(`\/sign-in\?next=\/apply\/\$\{serviceType\}`\)/);
});
