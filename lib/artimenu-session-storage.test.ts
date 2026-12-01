import assert from "node:assert/strict";
import test from "node:test";
import {
  artimenuSessionStorageKeys,
  readCompatibleSessionStorage,
  removeCompatibleSessionStorage,
  writeCompatibleSessionStorage,
} from "./artimenu-session-storage";

class MemoryStorage {
  readonly values = new Map<string, string>();

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  removeItem(key: string) {
    this.values.delete(key);
  }
}

test("ArtiMenu session storage keys keep the legacy TableScene key for migration only", () => {
  assert.deepEqual(artimenuSessionStorageKeys.cafeAStarterReset("menu-1"), {
    current: "artimenu:cafe-a-starter-reset:menu-1",
    legacy: "tablescene:cafe-a-starter-reset:menu-1",
  });
  assert.deepEqual(artimenuSessionStorageKeys.menuEditorScroll("menu-1"), {
    current: "artimenu:menu-editor:scroll:menu-1",
    legacy: "tablescene:menu-editor:scroll:menu-1",
  });
  assert.deepEqual(artimenuSessionStorageKeys.menuEditorBuilder("menu-1"), {
    current: "artimenu:menu-editor:builder:menu-1",
    legacy: "tablescene:menu-editor:builder:menu-1",
  });
});

test("legacy session storage values migrate to the ArtiMenu key on read", () => {
  const storage = new MemoryStorage();
  const keys = artimenuSessionStorageKeys.menuEditorBuilder("menu-1");
  storage.setItem(keys.legacy, "legacy-value");

  assert.equal(readCompatibleSessionStorage(storage, keys), "legacy-value");
  assert.equal(storage.getItem(keys.current), "legacy-value");
  assert.equal(storage.getItem(keys.legacy), null);
});

test("the ArtiMenu value wins when both current and legacy values exist", () => {
  const storage = new MemoryStorage();
  const keys = artimenuSessionStorageKeys.menuEditorScroll("menu-1");
  storage.setItem(keys.current, "current-value");
  storage.setItem(keys.legacy, "legacy-value");

  assert.equal(readCompatibleSessionStorage(storage, keys), "current-value");
  assert.equal(storage.getItem(keys.legacy), null);
});

test("writes use the ArtiMenu key and removals clear both generations", () => {
  const storage = new MemoryStorage();
  const keys = artimenuSessionStorageKeys.cafeAStarterReset("menu-1");
  storage.setItem(keys.legacy, "legacy-value");

  writeCompatibleSessionStorage(storage, keys, "current-value");
  assert.equal(storage.getItem(keys.current), "current-value");
  assert.equal(storage.getItem(keys.legacy), null);

  storage.setItem(keys.legacy, "stale-value");
  removeCompatibleSessionStorage(storage, keys);
  assert.equal(storage.getItem(keys.current), null);
  assert.equal(storage.getItem(keys.legacy), null);
});
