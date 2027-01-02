import assert from "node:assert/strict";
import test from "node:test";

import { catalogDesigns } from "./catalog-designs";
import { isTimeSaleActiveAt } from "./menu-time-sale-schedule";
import { startPreviewSalesEarlier } from "./preview-time-sale";
import { buildStarterPreviewData, buildStarterResetSample } from "./template-starter-preview";
import type { TemplateKey } from "./templates";

const MINUTE = 60_000;
const activeAt = (sale: ReturnType<typeof buildStarterPreviewData>["timeSales"][number], nowMs: number) =>
  isTimeSaleActiveAt({ active: true, scheduleType: sale.scheduleType, startsAt: sale.startsAt, endsAt: sale.endsAt!, dailyStartTime: sale.dailyStartTime, dailyEndTime: sale.dailyEndTime, timeZone: "Asia/Seoul" }, nowMs);

for (const design of catalogDesigns) {
  test(`${design.id}: the preview shows its sample sales to a visitor whose clock is slow`, () => {
    const source = buildStarterPreviewData(design.templateKey as TemplateKey, null, design.id);
    const before = structuredClone(source);
    const preview = startPreviewSalesEarlier(source);

    assert.deepEqual(source, before, "the sample itself stays as it is");
    assert.equal(preview.timeSales.length, source.timeSales.length);
    preview.timeSales.forEach((sale, index) => {
      const { startsAt, ...rest } = sale;
      const { startsAt: originalStart, ...original } = source.timeSales[index];
      assert.deepEqual(rest, original, "only the start moves");
      assert.ok(Date.parse(startsAt) <= Date.parse(originalStart));
      if (sale.scheduleType === "once") for (const late of [0, 4_000, 10 * MINUTE]) assert.ok(activeAt(sale, source.initialNowMs - late));
    });
  });

  test(`${design.id}: a restored menu keeps the sale length of the sample`, () => {
    const source = buildStarterPreviewData(design.templateKey as TemplateKey, null, design.id);
    const length = (sale: (typeof source.timeSales)[number]) => Date.parse(sale.endsAt!) - Date.parse(sale.startsAt);
    assert.deepEqual(buildStarterResetSample(design.templateKey as TemplateKey, design.id).timeSales.map(length), source.timeSales.map(length));
  });
}

test("a sale that has not started yet stays in the future", () => {
  const source = buildStarterPreviewData("cafe_design_a");
  const startsAt = new Date(source.initialNowMs + 5 * MINUTE).toISOString();
  const [sale] = startPreviewSalesEarlier({ ...source, timeSales: [{ ...source.timeSales[0], startsAt }] }).timeSales;
  assert.equal(sale.startsAt, startsAt);
});
