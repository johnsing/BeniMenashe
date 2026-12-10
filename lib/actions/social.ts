"use server";

import { redirect } from "@/i18n/navigation";
import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth";
import {
  getProfile,
  toggleBookmark,
  toggleFollow,
  toggleReaction,
  updateProfileRecord,
} from "@/lib/community";

function localeFrom(formData: FormData) {
  const value = String(formData.get("locale") ?? "td");
  return value === "he" || value === "en" ? value : "td";
}

export async function toggleReactionAction(postId: string) {
  const viewer = await getViewer();
  if (!viewer) return { error: "authRequired" as const };

  const result = toggleReaction(postId, viewer.id);
  return { ok: true as const, ...result };
}

export async function toggleBookmarkAction(postId: string) {
  const viewer = await getViewer();
  if (!viewer) return { error: "authRequired" as const };

  const result = toggleBookmark(postId, viewer.id);
  return { ok: true as const, ...result };
}

export async function toggleFollowAction(username: string) {
  const viewer = await getViewer();
  if (!viewer) return { error: "authRequired" as const };

  const profile = getProfile(username, viewer.id);
  if (!profile) return { error: "notFound" as const };

  const result = toggleFollow(viewer.id, profile.id);
  if (!result) return { error: "notFound" as const };

  return { ok: true as const, ...result };
}

export type ProfileState = { error?: string; success?: boolean } | undefined;

export async function updateProfile(
  _state: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const locale = localeFrom(formData);
  const viewer = await getViewer();
  if (!viewer) return { error: "authRequired" };

  const name = String(formData.get("name") ?? "").trim();
  const username = String(formData.get("username") ?? "")
    .trim()
    .toLowerCase();
  const bio = String(formData.get("bio") ?? "").trim();

  if (name.length < 2 || name.length > 60) return { error: "nameInvalid" };
  if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
    return { error: "usernameInvalid" };
  }
  if (bio.length > 300) return { error: "bioTooLong" };

  const result = updateProfileRecord({
    id: viewer.id,
    name,
    username,
    bio,
  });
  if (!result.ok) return { error: result.error };

  revalidatePath("/");
  redirect({ href: `/u/${username}`, locale });
}
