"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { FiCheckCircle, FiX } from "react-icons/fi";
import {
  isYouTubeId,
  sanitizeVideoTags,
  videoThumbnail,
  type Video,
} from "@/lib/videos";
import { addVideo } from "@/lib/videos-store";

export default function AddVideoDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (video: Video) => void;
}) {
  const t = useTranslations("Social.videos");
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [youtubeId, setYoutubeId] = useState("");
  const [title, setTitle] = useState("");
  const [speaker, setSpeaker] = useState("");
  const [description, setDescription] = useState("");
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

  const cleanId = youtubeId.trim();
  const previewId = isYouTubeId(cleanId) ? cleanId : null;

  function clearError() {
    if (error) setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const trimmedTitle = title.trim();
    if (!previewId) {
      setError(t("addDialog.youtubeIdError"));
      return;
    }
    if (trimmedTitle.length < 3 || trimmedTitle.length > 120) {
      setError(t("addDialog.titleError"));
      return;
    }
    if (speaker.trim().length > 80) {
      setError(t("addDialog.speakerError"));
      return;
    }
    if (description.trim().length > 800) {
      setError(t("addDialog.descriptionError"));
      return;
    }

    setSubmitting(true);
    const result = await addVideo({
      youtubeId: cleanId,
      title: trimmedTitle,
      speaker,
      description,
      tags: sanitizeVideoTags(tags),
    });

    if (!result.ok) {
      setSubmitting(false);
      setError(
        result.reason === "duplicate"
          ? t("addDialog.duplicateError")
          : result.reason === "invalid"
            ? t("addDialog.youtubeIdError")
            : t("addDialog.saveError"),
      );
      return;
    }

    onCreated(result.video);
  }

  return (
    <dialog
      ref={dialogRef}
      className="videos-dialog videos-add-dialog"
      aria-labelledby="videos-add-title"
      aria-describedby="videos-add-subtitle"
      onCancel={(event) => {
        event.preventDefault();
        if (!submitting) onClose();
      }}
      onMouseDown={(event) => {
        if (!submitting && event.target === dialogRef.current) onClose();
      }}
    >
      <form
        className="videos-add-form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        noValidate
      >
        <div className="videos-dialog-head">
          <div>
            <p className="videos-kicker">{t("addDialog.kicker")}</p>
            <h2 id="videos-add-title">{t("addDialog.title")}</h2>
            <p className="muted" id="videos-add-subtitle">
              {t("addDialog.subtitle")}
            </p>
          </div>

          <button
            type="button"
            className="videos-dialog-close"
            onClick={onClose}
            aria-label={t("addDialog.close")}
            disabled={submitting}
          >
            <FiX aria-hidden="true" />
          </button>
        </div>

        <div className="videos-dialog-body" data-lenis-prevent>
          <label className="field">
            {t("addDialog.youtubeId")}
            <input
              className="input videos-id-input"
              type="text"
              value={youtubeId}
              onChange={(event) => {
                setYoutubeId(event.target.value);
                clearError();
              }}
              placeholder={t("addDialog.youtubeIdPlaceholder")}
              dir="ltr"
              maxLength={11}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              required
            />
            <span className="field-hint">{t("addDialog.youtubeIdHint")}</span>
          </label>

          {previewId && (
            <div className="videos-url-preview">
              <Image
                src={videoThumbnail(previewId)}
                alt=""
                fill
                sizes="(min-width: 560px) 440px, 100vw"
                className="videos-url-preview-img"
              />
              <span>
                <FiCheckCircle aria-hidden="true" />
                {t("addDialog.preview")}
              </span>
            </div>
          )}

          <label className="field">
            {t("addDialog.titleLabel")}
            <input
              className="input"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                clearError();
              }}
              placeholder={t("addDialog.titlePlaceholder")}
              maxLength={120}
            />
            <span className="field-hint">{t("addDialog.titleHint")}</span>
          </label>

          <label className="field">
            {t("addDialog.speaker")}
            <input
              className="input"
              value={speaker}
              onChange={(event) => {
                setSpeaker(event.target.value);
                clearError();
              }}
              placeholder={t("addDialog.speakerPlaceholder")}
              maxLength={80}
            />
          </label>

          <label className="field">
            {t("addDialog.description")}
            <textarea
              className="input videos-add-textarea"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                clearError();
              }}
              placeholder={t("addDialog.descriptionPlaceholder")}
              rows={4}
              maxLength={800}
            />
          </label>

          <label className="field">
            {t("addDialog.tags")}
            <input
              className="input"
              value={tags}
              onChange={(event) => {
                setTags(event.target.value);
                clearError();
              }}
              placeholder={t("addDialog.tagsPlaceholder")}
            />
            <span className="field-hint">{t("addDialog.tagsHint")}</span>
          </label>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="videos-dialog-foot">
          <button
            type="button"
            className="btn"
            onClick={onClose}
            disabled={submitting}
          >
            {t("addDialog.cancel")}
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? t("addDialog.submitting") : t("addDialog.submit")}
          </button>
        </div>
      </form>
    </dialog>
  );
}
