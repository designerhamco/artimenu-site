import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

// docs/design-rules.md (2026-12-05): one token file holds every design value.
test("design standard tokens keep the approved values", () => {
  const tokens = read("../components/renewal/tokens.css");
  const value = (name: string) => tokens.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1].trim();
  assert.equal(value("--ds-ink"), "#000");
  assert.equal(value("--ds-ink-2"), "#333");
  assert.equal(value("--ds-ink-3"), "#777");
  assert.equal(value("--ds-ink-4"), "#999");
  assert.equal(value("--ds-line"), "#e2e2e2");
  assert.equal(value("--ds-bg-2"), "#f6f6f6");
  assert.equal(value("--ds-accent"), "#ff4600");
  assert.equal(value("--ds-radius"), "4px"); // 2026-12-06: parts use a small 4px corner
  assert.deepEqual(["--ds-h-sm", "--ds-h-md", "--ds-h-lg", "--ds-h-xl"].map(value), ["32px", "40px", "48px", "56px"]);
  const sizes = [...tokens.matchAll(/--ds-fs-(\d+):\s*(\d+)px/g)].map(match => Number(match[2]));
  assert.deepEqual(sizes, [12, 13, 14, 15, 17, 20, 26, 34]);
  const weights = [...tokens.matchAll(/--ds-fw-[a-z]+:\s*(\d+)/g)].map(match => Number(match[1]));
  assert.deepEqual(weights, [400, 600, 700]);
  // Customer menus never read these tokens.
  assert.match(read("../components/renewal/index.tsx"), /^import "\.\/tokens\.css";\nimport "\.\/renewal\.css";/);
});

test("site Latin alias covers English letters only; digits fall to Pretendard", () => {
  const fonts = read("../styles/fonts.css");
  assert.match(fonts, /font-family: "ArtiMenu Site Latin";[^}]*unicode-range: U\+0041-005A, U\+0061-007A;/);
  assert.doesNotMatch(fonts, /U\+0030-0039/);
});
