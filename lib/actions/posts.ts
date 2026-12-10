"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "@/i18n/navigation";
import { getViewer } from "@/lib/auth";
import {
  createComment,
  createPostRecord,
  deleteComment,
  deletePostRecord,
  getPostAuthorId,
  getPostById,
  updatePostRecord,
} from "@/lib/community";
import { normalizeTag } from "@/lib/slug";

export type PostFormState = {
  error?: string;
  values?: { title: string; tags: string; body: string };
} | undefined;

export type CommentState = { error?: string; success?: boolean } | undefined;

const TAG_RE = /^[a-z0-9-]{1,24}$/;

function localeFrom(formData: FormData) {
  const value = String(formData.get("locale") ?? "td");
  return value === "he" || value === "en" ? value : "td";
}

function parseTags(value: string) {
  const tags = [
    ...new Set(
      value
        .split(/[,\n]/)
        .map((tag) => normalizeTag(tag))
        .filter(Boolean),
    ),
  ];

  if (tags.length > 4) return { error: "tooManyTags" as const };
  if (tags.some((tag) => !TAG_RE.test(tag))) {
    return { error: "tagsInvalid" as const };
  }
  return { tags };
}

export async function createPost(
  _state: PostFormState,
  formData: FormData,
): Promise<PostFormState> {
  const locale = localeFrom(formData);
  const viewer = await getViewer();
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const tagInput = String(formData.get("tags") ?? "");

  const values = { title, tags: tagInput, body };
  if (!viewer) return { error: "authRequired", values };
  if (title.length < 5 || title.length > 120) {
    return { error: "titleInvalid", values };
  }
  if (body.length < 20) return { error: "bodyTooShort", values };
  if (body.length > 30000) return { error: "bodyTooLong", values };

  const parsed = parseTags(tagInput);
  if ("error" in parsed) return { error: parsed.error, values };

  const post = createPostRecord({
    authorId: viewer.id,
    title,
    body,
    tags: parsed.tags,
  });

  revalidatePath("/");
  redirect({ href: `/posts/${post.slug}`, locale });
}

export async function updatePost(
  _state: PostFormState,
  formData: FormData,
): Promise<PostFormState> {
  const locale = localeFrom(formData);
  const viewer = await getViewer();
  const postId = String(formData.get("postId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const tagInput = String(formData.get("tags") ?? "");

  const values = { title, tags: tagInput, body };
  if (!viewer) return { error: "authRequired", values };
  if (title.length < 5 || title.length > 120) {
    return { error: "titleInvalid", values };
  }
  if (body.length < 20) return { error: "bodyTooShort", values };
  if (body.length > 30000) return { error: "bodyTooLong", values };

  const parsed = parseTags(tagInput);
  if ("error" in parsed) return { error: parsed.error, values };

  const ok = updatePostRecord({
    id: postId,
    authorId: viewer.id,
    title,
    body,
    tags: parsed.tags,
  });
  if (!ok) return { error: "notOwner", values };

  const post = getPostById(postId, viewer.id);
  revalidatePath("/");
  redirect({ href: `/posts/${post?.slug ?? ""}`, locale });
}

export async function deletePost(formData: FormData) {
  const locale = localeFrom(formData);
  const viewer = await getViewer();
  if (!viewer) return redirect({ href: "/login", locale }) as never;

  const postId = String(formData.get("postId") ?? "");
  deletePostRecord(postId, viewer.id);
  revalidatePath("/");
  redirect({ href: "/", locale });
}

export async function addComment(
  _state: CommentState,
  formData: FormData,
): Promise<CommentState> {
  const viewer = await getViewer();
  const postId = String(formData.get("postId") ?? "");
  const body = String(formData.get("body") ?? "").trim();

  if (!viewer) return { error: "authRequired" };
  if (body.length < 2) return { error: "commentTooShort" };
  if (body.length > 2000) return { error: "commentTooLong" };
  if (!getPostAuthorId(postId)) return { error: "notFound" };

  createComment({ postId, authorId: viewer.id, body });
  refresh();
  return { success: true };
}

export async function removeComment(formData: FormData) {
  const viewer = await getViewer();
  if (!viewer) return;

  const commentId = String(formData.get("commentId") ?? "");
  deleteComment(commentId, viewer.id);
  refresh();
}
