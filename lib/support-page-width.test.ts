import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the support search band never grows past a phone screen", () => {
  const css = readFileSync("components/renewal/support.css", "utf8");
  // An auto grid column takes the width of the one-line chip row and lets the whole page slide sideways.
  assert.match(css, /\.am-sup-hero > \.am-sup-wrap \{ display: grid; grid-template-columns: minmax\(0, 1fr\);/);
  assert.match(css, /\.am-sup-hot \{[^}]*flex-wrap: nowrap;[^}]*overflow-x: auto;/);
});
