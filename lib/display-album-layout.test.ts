import assert from "node:assert/strict";
import test from "node:test";
import { getDisplayAlbumLayout } from "./display-album-layout";

test("a TV page with two categories of four shows four photos a row", () => {
  const layout = getDisplayAlbumLayout([4, 4], 1.82);
  assert.deepEqual([layout.columns, layout.rows], [4, 2]);
  assert.ok(layout.nameSize > 2.8);
});
test("half a screen and a portrait screen use two columns", () => {
  assert.equal(getDisplayAlbumLayout([4], 0.85).columns, 2);
  assert.equal(getDisplayAlbumLayout([4, 4], 0.55).columns, 2);
});
test("every category starts a new row and empty pages stay valid", () => {
  const layout = getDisplayAlbumLayout([5, 3], 1.82);
  assert.equal(layout.rows, Math.ceil(5 / layout.columns) + Math.ceil(3 / layout.columns));
  assert.equal(getDisplayAlbumLayout([], 1.82).columns, 1);
});
