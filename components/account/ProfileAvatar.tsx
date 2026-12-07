"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/app/components/ui/avatar";
import { getAccountAvatarColor, getAccountInitial } from "@/lib/account-profile";

/** `owner`: 사장 accounts always show ArtiMenu orange; others get a deep hue from their id. */
export default function ProfileAvatar({ userId, imageUrl, name, email, size = "control", owner = false }: {
  userId: string; imageUrl?: string | null; name?: string | null; email?: string | null; size?: "control" | "identity" | "editor"; owner?: boolean;
}) {
  // Remount when the photo is removed: the avatar keeps its "loaded" state otherwise and never shows the initial.
  return <Avatar key={imageUrl ? "photo" : "initial"} className="site-profile-avatar" data-color={getAccountAvatarColor(userId, owner)} data-size={size} aria-hidden="true">
    {imageUrl ? <AvatarImage src={imageUrl} alt="" className="object-cover" /> : null}
    <AvatarFallback>{getAccountInitial(name, email)}</AvatarFallback>
  </Avatar>;
}
