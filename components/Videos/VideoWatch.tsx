"use client";

import type { CSSProperties } from "react";
import { useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  FiExternalLink,
  FiFilm,
  FiPlay,
  FiShield,
  FiTrash2,
} from "react-icons/fi";
import { Link, useRouter } from "@/i18n/navigation";
import Avatar from "@/components/Social/Avatar";
import { avatarHue, relativeTime } from "@/lib/format";
import {
  getServerVideosSnapshot,
  getVideosSnapshot,
  removeVideo,
  subscribeToVideos,
  videoEmbedUrl,
  videoThumbnail,
  type VideoStore,
} from "@/lib/videos";

const subscribeToClient = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export default function VideoWatch({ youtubeId }: { youtubeId: string }) {
  const t = useTranslations("Social.videos");
  const locale = useLocale();
  const router = useRouter();

  const snapshot = useSyncExternalStore(
    subscribeToVideos,
    getVideosSnapshot,
    getServerVideosSnapshot,
  );
  const store = useMemo(() => JSON.parse(snapshot) as VideoStore, [snapshot]);

  const mounted = useSyncExternalStore(
    subscribeToClient,
    getClientSnapshot,
    getServerSnapshot,
  );

  const [playing, setPlaying] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const video = store.videos.find((item) => item.youtubeId === youtubeId);

  if (!mounted) {
    return (
      <div className="videos-empty" role="status" aria-live="polite">
        <span className="videos-empty-icon" aria-hidden="true">
          <FiFilm />
        </span>
        <p>{t("watch.loading")}</p>
      </div>
    );
  }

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

  const videoId = video.id;

  function handleRemove() {
    if (!confirming) {
      setConfirming(true);
      return;
    }

    removeVideo(videoId);
    router.push("/videos");
  }

  return (
    <article className="videos-watch">
      <nav className="crumbs" aria-label={t("watch.back")}>
        <Link href="/videos">{t("title")}</Link>
        <span aria-hidden="true">/</span>
        <span className="videos-watch-crumb" dir="auto">
          {video.title}
        </span>
      </nav>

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
              onClick={() => setPlaying(true)}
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
    </article>
  );
}
