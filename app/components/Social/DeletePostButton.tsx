"use client";

import { FiTrash2 } from "react-icons/fi";
import { useTranslations } from "next-intl";
import { useLocale } from "next-intl";
import { deletePost } from "@/app/actions/posts";

export default function DeletePostButton({ postId }: { postId: string }) {
  const t = useTranslations("Social.post");
  const locale = useLocale();

  return (
    <form
      action={deletePost}
      onSubmit={(event) => {
        if (!window.confirm(t("deleteConfirm"))) event.preventDefault();
      }}
    >
      <input type="hidden" name="postId" value={postId} />
      <input type="hidden" name="locale" value={locale} />
      <button type="submit" className="btn btn-danger btn-sm">
        <FiTrash2 aria-hidden="true" />
        {t("delete")}
      </button>
    </form>
  );
}
