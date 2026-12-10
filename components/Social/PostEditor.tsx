"use client";

import { useActionState, useState } from "react";
import { FiEdit3, FiEye } from "react-icons/fi";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { createPost, updatePost } from "@/lib/actions/posts";
import Markdown from "./Markdown";

export default function PostEditor({
  mode,
  postId,
  initialTitle = "",
  initialTags = "",
  initialBody = "",
  cancelHref = "/",
}: {
  mode: "create" | "edit";
  postId?: string;
  initialTitle?: string;
  initialTags?: string;
  initialBody?: string;
  cancelHref?: string;
}) {
  const locale = useLocale();
  const t = useTranslations("Social.editor");
  const tErrors = useTranslations("Social.errors");
  const [title, setTitle] = useState(initialTitle);
  const [tags, setTags] = useState(initialTags);
  const [body, setBody] = useState(initialBody);
  const [tab, setTab] = useState<"write" | "preview">("write");

  const action = mode === "edit" ? updatePost : createPost;
  const [state, formAction, pending] = useActionState(action, undefined);
  const error = state?.error ? tErrors(state.error) : null;

  return (
    <form action={formAction} className="editor">
      <input type="hidden" name="locale" value={locale} />
      {mode === "edit" && postId && (
        <input type="hidden" name="postId" value={postId} />
      )}

      <div className="editor-head">
        <div>
          <h1>{mode === "edit" ? t("editTitle") : t("newTitle")}</h1>
          <p className="muted">{t("markdownHint")}</p>
        </div>
        <Link href={cancelHref} className="btn btn-ghost">
          {t("cancel")}
        </Link>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <label className="field">
        <span>{t("title")}</span>
        <input
          name="title"
          className="input editor-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={t("titlePlaceholder")}
          minLength={5}
          maxLength={120}
          required
        />
      </label>

      <label className="field">
        <span>{t("tags")}</span>
        <input
          name="tags"
          className="input"
          value={tags}
          onChange={(event) => setTags(event.target.value)}
          placeholder="torah, parasha, community"
          maxLength={120}
        />
        <small className="field-hint">{t("tagsHint")}</small>
      </label>

      <div className="editor-tabs" role="tablist" aria-label={t("body")}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "write"}
          className={tab === "write" ? "is-active" : undefined}
          onClick={() => setTab("write")}
        >
          <FiEdit3 aria-hidden="true" /> {t("write")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "preview"}
          className={tab === "preview" ? "is-active" : undefined}
          onClick={() => setTab("preview")}
        >
          <FiEye aria-hidden="true" /> {t("preview")}
        </button>
      </div>

      {tab === "write" ? (
        <textarea
          name="body"
          className="input editor-body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder={t("bodyPlaceholder")}
          minLength={20}
          maxLength={30000}
          rows={18}
          required
        />
      ) : (
        <>
          <input type="hidden" name="body" value={body} />
          <div className="editor-preview">
            {body.trim() ? (
              <Markdown>{body}</Markdown>
            ) : (
              <p className="muted">{t("previewEmpty")}</p>
            )}
          </div>
        </>
      )}

      <div className="editor-foot">
        <span className="muted">
          {t("characters", { count: body.length })}
        </span>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending
            ? t("publishing")
            : mode === "edit"
              ? t("update")
              : t("publish")}
        </button>
      </div>
    </form>
  );
}
