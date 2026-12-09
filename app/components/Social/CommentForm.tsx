"use client";

import { useActionState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { addComment } from "@/app/actions/posts";

export default function CommentForm({ postId }: { postId: string }) {
  const t = useTranslations("Social");
  const [state, formAction, pending] = useActionState(addComment, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) formRef.current?.reset();
  }, [state]);

  const error = state?.error ? t(`errors.${state.error}`) : null;

  return (
    <form ref={formRef} action={formAction} className="comment-form">
      <input type="hidden" name="postId" value={postId} />
      <textarea
        name="body"
        className="input comment-textarea"
        placeholder={t("post.commentPlaceholder")}
        aria-label={t("post.commentPlaceholder")}
        required
        minLength={2}
        maxLength={2000}
        rows={3}
      />
      {error && <p className="form-error">{error}</p>}
      <div className="comment-form-foot">
        <span className="muted">{t("post.commentHint")}</span>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? t("post.commenting") : t("post.postComment")}
        </button>
      </div>
    </form>
  );
}
