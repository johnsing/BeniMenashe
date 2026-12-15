"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { FiPlus, FiX } from "react-icons/fi";
import { addQaQuestion, sanitizeTags, type QaQuestion } from "@/lib/qa";
import Avatar from "@/components/Social/Avatar";

export default function AskQuestionDialog({
  onClose,
  defaultAuthor,
  anonymousLabel,
  onCreated,
}: {
  onClose: () => void;
  defaultAuthor: string;
  anonymousLabel: string;
  onCreated: (question: QaQuestion) => void;
}) {
  const t = useTranslations("Social.qa");
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [name, setName] = useState(defaultAuthor);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanTitle = title.trim();
    const cleanBody = body.trim();

    if (cleanTitle.length < 8 || cleanTitle.length > 140) {
      setError(t("modal.titleError"));
      return;
    }

    if (cleanBody.length < 20) {
      setError(t("modal.detailsError"));
      return;
    }

    if (!defaultAuthor && name.trim().length > 60) {
      setError(t("modal.nameError"));
      return;
    }

    const parsedTags = sanitizeTags(tags);

    const question = addQaQuestion({
      title: cleanTitle,
      body: cleanBody,
      tags: parsedTags,
      author: defaultAuthor || name.trim() || anonymousLabel,
    });

    setName(defaultAuthor);
    setTitle("");
    setBody("");
    setTags("");
    setError(null);
    onCreated(question);
  }

  return (
    <dialog
      ref={dialogRef}
      className="qa-dialog"
      aria-labelledby="qa-ask-title"
      aria-describedby="qa-ask-subtitle"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <form className="qa-dialog-form" onSubmit={handleSubmit} noValidate>
        <div className="qa-dialog-head">
          <div>
            <p className="qa-kicker">{t("modal.kicker")}</p>
            <h2 id="qa-ask-title">{t("modal.title")}</h2>
            <p className="muted" id="qa-ask-subtitle">
              {t("modal.subtitle")}
            </p>
          </div>
          <button
            type="button"
            className="qa-dialog-close"
            onClick={onClose}
            aria-label={t("modal.close")}
          >
            <FiX aria-hidden="true" />
          </button>
        </div>

        <div className="qa-dialog-body" data-lenis-prevent>
          {defaultAuthor ? (
            <div className="qa-dialog-identity">
              <Avatar name={defaultAuthor} username={defaultAuthor} size={32} />
              <span>{t("modal.postingAs", { name: defaultAuthor })}</span>
            </div>
          ) : (
            <label className="field">
              <span>{t("modal.name")}</span>
              <input
                className="input"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={t("modal.namePlaceholder")}
                maxLength={60}
                autoComplete="name"
              />
              <span className="field-hint">{t("modal.nameHint")}</span>
            </label>
          )}

          <label className="field">
            <span>{t("modal.questionTitle")}</span>
            <input
              className="input"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t("modal.titlePlaceholder")}
              maxLength={140}
              required
            />
            <span className="field-hint">{t("modal.titleHint")}</span>
          </label>

          <label className="field">
            <span>{t("modal.details")}</span>
            <textarea
              className="input qa-dialog-textarea"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder={t("modal.detailsPlaceholder")}
              rows={6}
              maxLength={4000}
              required
            />
            <span className="field-hint">{t("modal.detailsHint")}</span>
          </label>

          <label className="field">
            <span>{t("modal.tags")}</span>
            <input
              className="input"
              type="text"
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              placeholder={t("modal.tagsPlaceholder")}
              maxLength={100}
            />
            <span className="field-hint">{t("modal.tagsHint")}</span>
          </label>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="qa-dialog-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t("modal.cancel")}
          </button>
          <button type="submit" className="btn btn-primary">
            <FiPlus aria-hidden="true" />
            {t("modal.submit")}
          </button>
        </div>
      </form>
    </dialog>
  );
}
