type SessionStorageAdapter = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type CompatibleSessionStorageKeys = {
  current: string;
  legacy: string;
};

function createCompatibleKeys(currentPrefix: string, legacyPrefix: string, menuId: string) {
  return {
    current: `${currentPrefix}:${menuId}`,
    legacy: `${legacyPrefix}:${menuId}`,
  } satisfies CompatibleSessionStorageKeys;
}

export const artimenuSessionStorageKeys = {
  cafeAStarterReset(menuId: string) {
    return createCompatibleKeys(
      "artimenu:cafe-a-starter-reset",
      "tablescene:cafe-a-starter-reset",
      menuId,
    );
  },
  menuEditorScroll(menuId: string) {
    return createCompatibleKeys(
      "artimenu:menu-editor:scroll",
      "tablescene:menu-editor:scroll",
      menuId,
    );
  },
  menuEditorBuilder(menuId: string) {
    return createCompatibleKeys(
      "artimenu:menu-editor:builder",
      "tablescene:menu-editor:builder",
      menuId,
    );
  },
};

export function readCompatibleSessionStorage(
  storage: SessionStorageAdapter,
  keys: CompatibleSessionStorageKeys,
) {
  const currentValue = storage.getItem(keys.current);
  if (currentValue !== null) {
    try {
      storage.removeItem(keys.legacy);
    } catch {
      // A legacy value is harmless when the current value is already available.
    }
    return currentValue;
  }

  const legacyValue = storage.getItem(keys.legacy);
  if (legacyValue === null) return null;

  try {
    storage.setItem(keys.current, legacyValue);
    storage.removeItem(keys.legacy);
  } catch {
    // Continue with the legacy value when storage migration is unavailable.
  }

  return legacyValue;
}

export function writeCompatibleSessionStorage(
  storage: SessionStorageAdapter,
  keys: CompatibleSessionStorageKeys,
  value: string,
) {
  storage.setItem(keys.current, value);
  try {
    storage.removeItem(keys.legacy);
  } catch {
    // The new value is authoritative even if legacy cleanup is unavailable.
  }
}

export function removeCompatibleSessionStorage(
  storage: SessionStorageAdapter,
  keys: CompatibleSessionStorageKeys,
) {
  for (const key of [keys.current, keys.legacy]) {
    try {
      storage.removeItem(key);
    } catch {
      // Session storage can be unavailable in private browsing or strict modes.
    }
  }
}
