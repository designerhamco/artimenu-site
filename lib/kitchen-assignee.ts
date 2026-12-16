/*
 * 주방 조리 담당 배정 (2026-12-16): shared types and the kitchen settings kept in menu_sites.settings.kitchen.
 * assign: show assignees on the kitchen (default on; still hidden while nobody but the owner can do kitchen work).
 * askFinish: after the last flag of an order, offer 조리 완료 in a bottom note (default on; never finishes by itself).
 */

export const KITCHEN_SPLIT_LABELS = ["A", "B", "C", "D"] as const;

export type KitchenAssignee = { userId: string; name: string; owner: boolean; roleLabel?: string };
export type KitchenItemSplit = { id: string; label: string; quantity: number; assignee: string | null; done: boolean };
export type KitchenSettings = { assign: boolean; askFinish: boolean };

export function readKitchenSettings(settings: unknown): KitchenSettings {
  const kitchen = settings && typeof settings === "object" ? (settings as { kitchen?: unknown }).kitchen : undefined;
  const value = kitchen && typeof kitchen === "object" ? kitchen as Record<string, unknown> : {};
  return { assign: value.assign !== false, askFinish: value.askFinish !== false };
}

/** The first letter of the name, for the round mark (사장님 → 사). */
export function kitchenAssigneeInitial(name: string) {
  return [...name.trim()][0] ?? "?";
}
