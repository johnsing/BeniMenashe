"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  FiExternalLink,
  FiShield,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import Avatar from "@/components/Social/Avatar";
import { relativeTime } from "@/lib/format";
import { removeVideo, type Video } from "@/lib/videos";

export default function VideoPlayerDialog({
  video,
  locale,
  onClose,
}: {
  video: Video;
  locale: string;
  onClose: () => void;
}) {
  const t = useTranslations("Social.videos");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) dialog.showModal();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
    };
  }, []);

  function handleRemove() {
    if (!confirming) {
      setConfirming(true);
      return;
    }

    removeVideo(video.id);
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="videos-dialog videos-player-dialog"
      aria-labelledby="videos-player-title"
      aria-describedby="videos-player-description"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="videos-player-inner">
        <div className="videos-dialog-head videos-player-head">
          <div>
            <p className="videos-kicker">{t("player.kicker")}</p>
            <h2 id="videos-player-title" dir="auto">
              {video.title}
            </h2>
          </div>

          <button
            type="button"
            className="videos-dialog-close"
            onClick={onClose}
            aria-label={t("player.close")}
          >
            <FiX aria-hidden="true" />
          </button>
        </div>

        <div className="videos-player-frame">
          <iframe
            className="videos-iframe"
            src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>

        <div className="videos-player-body">
          <div className="videos-player-meta">
            <Avatar
              name={video.speaker || t("community")}
              username={video.speaker || "community"}
              size={34}
            />
            <div className="videos-player-byline">
              <strong dir="auto">{video.speaker || t("community")}</strong>
              <span>{relativeTime(video.createdAt, locale)}</span>
            </div>
          </div>

          {video.description && (
            <p
              className="videos-player-desc"
              id="videos-player-description"
              dir="auto"
            >
              {video.description}
            </p>
          )}

          {video.tags.length > 0 && (
            <div className="videos-player-tags">
              {video.tags.map((tag) => (
                <span key={tag} className="videos-tag-pill" dir="auto">
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <p className="videos-privacy">
            <FiShield aria-hidden="true" />
            <span>{t("privacy")}</span>
          </p>

          <div className="videos-player-actions">
            <a
              className="btn btn-sm"
              href={`https://www.youtube.com/watch?v=${video.youtubeId}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("player.watchOnYouTube")}
              <FiExternalLink aria-hidden="true" />
            </a>

            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleRemove}
            >
              <FiTrash2 aria-hidden="true" />
              {confirming ? t("player.confirmRemove") : t("player.remove")}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
