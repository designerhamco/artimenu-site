/**
 * 주문 받기 · 호출 받기 switch state: on only when it can take effect (published, a table in use, feature available).
 * A saved "on" with no table in use is switched off on the server before pages read it
 * (`clearReceptionWithoutActiveTables`, 2026-12-14), so the switch never needs to show a stuck "on".
 */
export function operationFeatureToggleState({ enabled, published, activeTablesReady, canEnable, pending = false }: {
  enabled: boolean; published: boolean; activeTablesReady: boolean | null; canEnable: boolean; pending?: boolean;
}) {
  const ready = published && activeTablesReady === true && canEnable;
  return { ready, checked: ready && enabled, disabled: pending || !ready };
}
