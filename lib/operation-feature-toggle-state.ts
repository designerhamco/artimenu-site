/**
 * 주문 받기 · 호출 받기 switch state: on only when it can take effect (published, a table in use, at least one table
 * that takes this feature, feature available). A saved "on" that cannot take effect is switched off on the server
 * before pages read it (`clearReceptionWithoutReceivingPoints`, 2026-12-14), so the switch never shows a stuck "on".
 */
export function operationFeatureToggleState({ enabled, published, activeTablesReady, receivingReady = true, canEnable, pending = false }: {
  enabled: boolean; published: boolean; activeTablesReady: boolean | null; receivingReady?: boolean | null; canEnable: boolean; pending?: boolean;
}) {
  const ready = published && activeTablesReady === true && receivingReady === true && canEnable;
  return { ready, checked: ready && enabled, disabled: pending || !ready };
}

/**
 * Why the switch cannot be turned on: the cause, then what fixes it (2026-12-14, user: "원인과 이렇게 고쳐야 쓸 수 있어").
 * `link` names where the fix lives. Null when it can be turned on.
 */
export function operationFeatureBlockedReason({ feature, published, activeTablesReady, receivingReady = true, canEnable }: {
  feature: "orders" | "calls"; published: boolean; activeTablesReady: boolean | null; receivingReady?: boolean | null; canEnable: boolean;
}): { text: string; link: "publish" | "tables" | null } | null {
  const label = feature === "orders" ? "주문" : "호출";
  if (!published) return { text: "메뉴판이 비공개라 켤 수 없어요. 공개로 바꾸면 켤 수 있어요.", link: "publish" };
  if (activeTablesReady === null || receivingReady === null) return { text: "테이블 상태를 불러오지 못했어요. 새로고침해 주세요.", link: null };
  if (!activeTablesReady) return { text: "등록된 테이블이 없어서 켤 수 없어요. 테이블 배치에서 테이블이나 키오스크를 등록하면 켤 수 있어요.", link: "tables" };
  if (!receivingReady) return { text: `${label}을 받는 테이블이 없어서 켤 수 없어요. 테이블 배치에서 테이블별 ${label} 받기를 켜면 켤 수 있어요.`, link: "tables" };
  if (!canEnable) return { text: "지금은 이 기능을 쓸 수 없어요.", link: null };
  return null;
}
