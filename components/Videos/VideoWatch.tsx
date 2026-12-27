"use client";

import type { CSSProperties } from "react";
import { useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { FiFilm, FiPlay, FiShield } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import Avatar from "@/components/Avatar";
import { avatarHue, relativeTime } from "@/lib/format";
import { videoEmbedUrl, videoThumbnail } from "@/lib/videos";
import { refreshVideos, useVideos } from "@/lib/videos-store";

export default function VideoWatch({ youtubeId }: { youtubeId: string }) {
  const t = useTranslations("Social.videos");
  const locale = useLocale();
  const { status, videos } = useVideos();
  const [playingId, setPlayingId] = useState<string | null>(null);

  if (status === "loading") {
    return (
      <div className="videos-empty" role="status" aria-live="polite">
        <span className="videos-empty-icon" aria-hidden="true">
          <FiFilm />
        </span>
        <p>{t("watch.loading")}</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="videos-empty">
        <span className="videos-empty-icon" aria-hidden="true">
          <FiFilm />
        </span>
        <h1>{t("loadErrorTitle")}</h1>
        <p>{t("loadErrorBody")}</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void refreshVideos()}
        >
          {t("retry")}
        </button>
      </div>
    );
  }

  const video = videos.find((item) => item.youtubeId === youtubeId);

  if (!video) {
    return (
      <div className="videos-empty">
        <span className="videos-empty-icon" aria-hidden="true">
          <FiFilm />
        </span>
        <h1>{t("watch.notFoundTitle")}</h1>
        <p>{t("watch.notFoundBody")}</p>
        <Link href="/videos" className="btn btn-primary">
          {t("watch.browse")}
        </Link>
      </div>
    );
  }

  const playing = playingId === video.youtubeId;

  return (
    <article className="videos-watch">
      <div className="videos-watch-card">
        <div className="videos-player-frame">
          {playing ? (
            <iframe
              className="videos-iframe"
              src={videoEmbedUrl(video.youtubeId, true)}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : (
            <button
              type="button"
              className="videos-watch-poster"
              onClick={() => setPlayingId(video.youtubeId)}
              aria-label={`${t("playVideo")}: ${video.title}`}
            >
              <Image
                src={videoThumbnail(video.youtubeId)}
                alt=""
                fill
                sizes="(min-width: 1000px) 900px, 100vw"
                className="videos-card-img"
              />
              <span className="videos-card-shade" aria-hidden="true" />
              <span className="videos-card-play" aria-hidden="true">
                <FiPlay />
              </span>
            </button>
          )}
        </div>

        <div className="videos-player-body">
          <header className="videos-watch-head">
            <p className="videos-kicker">{t("player.kicker")}</p>
            <h1 dir="auto">{video.title}</h1>

            <div className="videos-player-meta">
              <Avatar
                name={video.speaker || t("community")}
                username={video.speaker || "community"}
                size={38}
              />
              <div className="videos-player-byline">
                <strong dir="auto">
                  {video.speaker || t("community")}
                </strong>
                <span>{relativeTime(video.createdAt, locale)}</span>
              </div>
            </div>
          </header>

          {video.tags.length > 0 && (
            <div className="videos-player-tags">
              {video.tags.map((tag) => (
                <span
                  key={tag}
                  className="videos-tag-pill"
                  dir="auto"
                  style={{ "--tag-hue": avatarHue(tag) } as CSSProperties}
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {video.description && (
            <p className="videos-player-desc" dir="auto">
              {video.description}
            </p>
          )}

          <p className="videos-privacy">
            <FiShield aria-hidden="true" />
            <span>{t("privacy")}</span>
          </p>
        </div>
      </div>
    </article>
  );
}
