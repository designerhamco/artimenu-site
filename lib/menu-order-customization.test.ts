import assert from "node:assert/strict";
import test from "node:test";
import {
  getApplicableOrderOptionGroups, hasOrderCustomizationContent, parseMenuOrderCustomization, readMenuOrderCustomization,
  resolveOrderOptionChoices,
} from "./menu-order-customization";

const sweet = { id: "g1", name: "당도", required: true, max: 1, choices: [{ id: "s30", name: "30%", price: 0 }, { id: "s50", name: "50%", price: 0 }] };
const ice = { id: "g2", name: "얼음", required: true, max: 1, priceColumnIds: ["ice"], choices: [{ id: "i1", name: "적게", price: 0 }] };
const topping = { id: "g3", name: "토핑 추가", required: false, max: 2, choices: [
  { id: "t1", name: "펄", price: 500 }, { id: "t2", name: "코코넛", price: 500 }, { id: "t3", name: "밀크폼", price: 1000 },
] };
const config = { title: "", choices: [], allowRequest: true, groups: [sweet, ice, topping] };

test("option groups parse with their rules and prices", () => {
  const parsed = parseMenuOrderCustomization(config);
  assert.deepEqual(parsed.groups, [sweet, ice, topping]);
  assert.equal(hasOrderCustomizationContent(parsed), true);
  assert.equal(parseMenuOrderCustomization({ title: "", choices: [], allowRequest: false, groups: [] }).groups, undefined);
  assert.deepEqual(readMenuOrderCustomization({ title: "맵기", choices: ["순한맛"], allowRequest: false }).choices, ["순한맛"]);
});

test("invalid option groups are refused", () => {
  const bad = (groups: unknown, extra: object = {}) =>
    assert.throws(() => parseMenuOrderCustomization({ title: "", choices: [], allowRequest: false, groups, ...extra }));
  bad([{ ...sweet, name: " " }]);
  bad([{ ...sweet, choices: [] }]);
  bad([{ ...sweet, max: 3 }]);
  bad([{ ...sweet, max: 0 }]);
  bad([{ ...topping, choices: [{ id: "t1", name: "펄", price: -1 }] }]);
  bad([{ ...topping, choices: [{ id: "t1", name: "펄", price: 0.5 }] }]);
  bad([{ ...topping, max: 2, choices: [{ id: "t1", name: "펄", price: 0 }, { id: "t2", name: "펄", price: 0 }] }]);
  bad([sweet, { ...topping, choices: [{ id: "s30", name: "펄", price: 0 }], max: 1 }]);
  bad([sweet, { ...sweet, id: "g9", choices: [{ id: "x", name: "a", price: 0 }] }]);
  bad([{ ...ice, priceColumnIds: [] }]);
  bad(Array.from({ length: 6 }, (_, index) => ({ ...sweet, id: "g" + index, name: "묶음" + index, choices: [{ id: "c" + index, name: "a", price: 0 }] })));
  bad([sweet], { title: "맵기", choices: ["순한맛"] });
});

test("picked choices follow the selected price, required and max rules", () => {
  const forIce = getApplicableOrderOptionGroups(config, "ice");
  const forHot = getApplicableOrderOptionGroups(config, "hot");
  assert.deepEqual(forHot.map(group => group.id), ["g1", "g3"]);
  assert.deepEqual(resolveOrderOptionChoices(forIce, ["s50", "i1", "t1", "t3"]), {
    price: 1500,
    lines: [
      { group: "당도", choice: "50%", price: 0 }, { group: "얼음", choice: "적게", price: 0 },
      { group: "토핑 추가", choice: "펄", price: 500 }, { group: "토핑 추가", choice: "밀크폼", price: 1000 },
    ],
  });
  assert.equal(resolveOrderOptionChoices(forHot, ["s30"])?.price, 0);
  assert.equal(resolveOrderOptionChoices(forHot, ["s30", "i1"]), null);
  assert.equal(resolveOrderOptionChoices(forIce, ["s30"]), null);
  assert.equal(resolveOrderOptionChoices(forIce, ["s30", "s50", "i1"]), null);
  assert.equal(resolveOrderOptionChoices(forIce, ["s30", "i1", "t1", "t2", "t3"]), null);
  assert.equal(resolveOrderOptionChoices(forIce, ["s30", "i1", "nope"]), null);
  assert.equal(resolveOrderOptionChoices(forIce, ["s30", "s30", "i1"]), null);
});
