/** Appearance only: remembers whether the signed-in account shows the owner (orange) avatar before its role loads. */
const key = (userId: string) => `am_avatar_owner:${userId}`;

export function readRememberedAvatarOwner(userId: string | null | undefined) {
  if (!userId || typeof window === "undefined") return true;
  try { return window.localStorage.getItem(key(userId)) !== "0"; } catch { return true; }
}

export function rememberAvatarOwner(userId: string, owner: boolean) {
  try { window.localStorage.setItem(key(userId), owner ? "1" : "0"); } catch { /* storage unavailable: the role still loads */ }
}
