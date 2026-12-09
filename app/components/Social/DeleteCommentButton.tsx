"use client";

import { useTranslations } from "next-intl";
import { removeComment } from "@/app/actions/posts";

export default function DeleteCommentButton({ commentId }: { commentId: string }) {
  const t = useTranslations("Social.post");

  return (
    <form
      action={removeComment}
      onSubmit={(event) => {
        if (!window.confirm(t("deleteCommentConfirm"))) event.preventDefault();
      }}
    >
      <input type="hidden" name="commentId" value={commentId} />
      <button type="submit" className="comment-delete">
        {t("deleteComment")}
      </button>
    </form>
  );
}
