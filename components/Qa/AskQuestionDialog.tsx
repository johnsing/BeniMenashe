"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useTranslations } from "next-intl";
import { FiPlus, FiX } from "react-icons/fi";
import { sanitizeTags, type QaQuestion } from "@/lib/qa";
import { addQaQuestion } from "@/lib/qa-store";

export default function AskQuestionDialog({
  onClose,
  anonymousLabel,
  onCreated,
}: {
  onClose: () => void;
  anonymousLabel: string;
  onCreated: (question: QaQuestion) => void;
}) {
  const t = useTranslations("Social.qa");
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLInputElement>("input")?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
    };
  }, []);

  function clearError() {
    if (error) setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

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

    if (cleanBody.length > 4000) {
      setError(t("modal.detailsTooLong"));
      return;
    }

    if (name.trim().length > 60) {
      setError(t("modal.nameError"));
      return;
    }

    setSubmitting(true);
    const result = await addQaQuestion({
      title: cleanTitle,
      body: cleanBody,
      tags: sanitizeTags(tags),
      author: name.trim() || anonymousLabel,
    });

    if (!result.ok) {
      setSubmitting(false);
      setError(t("modal.saveError"));
      return;
    }

    setName("");
    setTitle("");
    setBody("");
    setTags("");
    setError(null);
    onCreated(result.question);
  }

  return (
    <dialog
      ref={dialogRef}
      className="qa-dialog"
      aria-labelledby="qa-ask-title"
      aria-describedby="qa-ask-subtitle"
      onCancel={(event) => {
        event.preventDefault();
        if (!submitting) onClose();
      }}
      onMouseDown={(event) => {
        if (!submitting && event.target === dialogRef.current) onClose();
      }}
    >
      <form
        className="qa-dialog-form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        noValidate
      >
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
            disabled={submitting}
          >
            <FiX aria-hidden="true" />
          </button>
        </div>

        <div className="qa-dialog-body" data-lenis-prevent>
          <label className="field">
            <span>{t("modal.name")}</span>
            <input
              className="input"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearError();
              }}
              placeholder={t("modal.namePlaceholder")}
              maxLength={60}
              autoComplete="name"
            />
            <span className="field-hint">{t("modal.nameHint")}</span>
          </label>

          <label className="field">
            <span>{t("modal.questionTitle")}</span>
            <input
              className="input"
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                clearError();
              }}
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
              onChange={(event) => {
                setBody(event.target.value);
                clearError();
              }}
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
              onChange={(event) => {
                setTags(event.target.value);
                clearError();
              }}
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
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            disabled={submitting}
          >
            {t("modal.cancel")}
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <FiPlus aria-hidden="true" />
            {submitting ? t("modal.submitting") : t("modal.submit")}
          </button>
        </div>
      </form>
    </dialog>
  );
}
