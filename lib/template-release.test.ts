import assert from "node:assert/strict";
import test from "node:test";

import { catalogDesigns } from "./catalog-designs";
import { isTemplateNew, TEMPLATE_NEW_DAYS, TEMPLATE_RELEASE_DATES } from "./template-release";

const releases = { demo: "2026-12-10" };
const kst = (iso: string) => Date.parse(iso);

test("NEW lasts from the release day in Korea for the set number of days, then ends by itself", () => {
  assert.equal(isTemplateNew("demo", kst("2026-12-09T23:59:59+09:00"), releases), false);
  assert.equal(isTemplateNew("demo", kst("2026-12-10T00:00:00+09:00"), releases), true);
  assert.equal(isTemplateNew("demo", kst("2027-01-08T23:59:59+09:00"), releases), TEMPLATE_NEW_DAYS === 30);
  assert.equal(isTemplateNew("demo", kst("2027-01-09T00:00:00+09:00"), releases), false);
});

test("unknown templates and malformed dates never show NEW", () => {
  assert.equal(isTemplateNew("other", kst("2026-12-12T12:00:00+09:00"), releases), false);
  assert.equal(isTemplateNew("demo", kst("2026-12-12T12:00:00+09:00"), { demo: "12/10/2026" }), false);
});

test("every listed release date names a catalog design and is a real date", () => {
  const ids = new Set(catalogDesigns.map(design => design.id));
  for (const [id, date] of Object.entries(TEMPLATE_RELEASE_DATES)) {
    assert.ok(ids.has(id), `${id} is not a catalog design`);
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(Number.isFinite(Date.parse(`${date}T00:00:00+09:00`)));
  }
});
