/**
 * 주문 받기 · 호출 받기 switch state (2026-12-14, user: "스위치 끄기 허용"): a flag saved on that cannot take effect
 * (no table in use, not published, feature unavailable) is still shown on and pressable, so the owner can turn it off.
 * Otherwise 테이블 배치 and the database floor guard stay locked by the saved flag with no way to unlock them.
 */
export function operationFeatureToggleState({ enabled, published, activeTablesReady, canEnable, pending = false }: {
  enabled: boolean; published: boolean; activeTablesReady: boolean | null; canEnable: boolean; pending?: boolean;
}) {
  const ready = published && activeTablesReady === true && canEnable;
  const stuckOn = enabled && !ready;
  return { ready, stuckOn, checked: (ready && enabled) || stuckOn, disabled: pending || (!ready && !stuckOn) };
}
