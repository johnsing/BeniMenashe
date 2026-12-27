"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import {
  FiFilm,
  FiHelpCircle,
  FiPlus,
  FiSearch,
  FiX,
} from "react-icons/fi";
import { avatarHue } from "@/lib/format";
import { videoWatchHref } from "@/lib/videos";
import { refreshVideos, useVideos } from "@/lib/videos-store";
import AddVideoDialog from "./AddVideoDialog";
import VideoCard from "./VideoCard";

type VideoTab = "latest" | "title";

export default function VideosBoard() {
  const t = useTranslations("Social.videos");
  const locale = useLocale();
  const router = useRouter();

  const { status, videos: allVideos } = useVideos();

  const [tab, setTab] = useState<VideoTab>("latest");
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const video of allVideos) {
      for (const videoTag of video.tags) {
        counts.set(videoTag, (counts.get(videoTag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10);
  }, [allVideos]);

  const activeTag =
    tag && tagCounts.some(([candidate]) => candidate === tag) ? tag : null;

  const speakerCount = useMemo(() => {
    const speakers = new Set(
      allVideos
        .map((video) => video.speaker.trim().toLowerCase())
        .filter(Boolean),
    );
    return speakers.size;
  }, [allVideos]);

  const topicCount = useMemo(() => {
    const topics = new Set<string>();
    for (const video of allVideos) {
      for (const videoTag of video.tags) topics.add(videoTag.toLowerCase());
    }
    return topics.size;
  }, [allVideos]);

  const videos = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return allVideos
      .filter((video) => !activeTag || video.tags.includes(activeTag))
      .filter(
        (video) =>
          !needle ||
          video.title.toLowerCase().includes(needle) ||
          video.speaker.toLowerCase().includes(needle) ||
          video.description.toLowerCase().includes(needle) ||
          video.tags.some((videoTag) =>
            videoTag.toLowerCase().includes(needle),
          ),
      )
      .sort((a, b) =>
        tab === "title"
          ? a.title.localeCompare(b.title)
          : b.createdAt - a.createdAt,
      );
  }, [allVideos, activeTag, query, tab]);

  const hasFilters = Boolean(query.trim() || activeTag);

  function clearFilters() {
    setQuery("");
    setTag(null);
  }

  return (
    <>
      <section className="videos-hero">
        <div className="videos-hero-copy">
          <p className="videos-kicker">{t("kicker")}</p>
          <h1>{t("title")}</h1>
          <p className="videos-hero-sub">{t("subtitle")}</p>

          <div className="videos-hero-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setAddOpen(true)}
              disabled={status !== "ready"}
            >
              <FiPlus aria-hidden="true" />
              {t("add")}
            </button>
          </div>

          <dl className="videos-stats">
            <div>
              <dt>{t("stats.videos")}</dt>
              <dd>{allVideos.length}</dd>
            </div>
            <div>
              <dt>{t("stats.speakers")}</dt>
              <dd>{speakerCount}</dd>
            </div>
            <div>
              <dt>{t("stats.topics")}</dt>
              <dd>{topicCount}</dd>
            </div>
          </dl>
        </div>

        <span className="videos-hero-mark" aria-hidden="true">
          וידאו
        </span>
      </section>

      {status === "ready" && allVideos.length > 0 && (
        <>
          <div className="videos-toolbar">
            <div className="videos-tabs" aria-label={t("tabsLabel")}>
              {(["latest", "title"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={tab === item}
                  className={`videos-tab${tab === item ? " is-active" : ""}`}
                  onClick={() => setTab(item)}
                >
                  {t(`tabs.${item}`)}
                </button>
              ))}
            </div>

            <div className="videos-search">
              <FiSearch className="videos-search-icon" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("searchPlaceholder")}
                aria-label={t("searchLabel")}
              />
              {query && (
                <button
                  type="button"
                  className="videos-search-clear"
                  onClick={() => setQuery("")}
                  aria-label={t("clearSearch")}
                >
                  <FiX aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {tagCounts.length > 0 && (
            <div className="videos-tag-row" aria-label={t("filterLabel")}>
              <button
                type="button"
                aria-pressed={activeTag === null}
                className={`videos-tag-filter${
                  activeTag === null ? " is-active" : ""
                }`}
                onClick={() => setTag(null)}
              >
                {t("allTags")}
              </button>
              {tagCounts.map(([tagName, count]) => (
                <button
                  key={tagName}
                  type="button"
                  aria-pressed={activeTag === tagName}
                  className={`videos-tag-filter${
                    activeTag === tagName ? " is-active" : ""
                  }`}
                  onClick={() => setTag(activeTag === tagName ? null : tagName)}
                >
                  <i
                    aria-hidden="true"
                    style={{ background: `hsl(${avatarHue(tagName)} 62% 46%)` }}
                  />
                  <span className="videos-tag-name" dir="auto">
                    {tagName}
                  </span>
                  <span className="videos-tag-count">{count}</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {status === "loading" ? (
        <div className="videos-empty" role="status" aria-live="polite">
          <span className="videos-empty-icon" aria-hidden="true">
            <FiFilm />
          </span>
          <p>{t("loading")}</p>
        </div>
      ) : status === "error" ? (
        <div className="videos-empty">
          <span className="videos-empty-icon" aria-hidden="true">
            <FiFilm />
          </span>
          <h2>{t("loadErrorTitle")}</h2>
          <p>{t("loadErrorBody")}</p>
          <button
            type="button"
            className="btn"
            onClick={() => void refreshVideos()}
          >
            {t("retry")}
          </button>
        </div>
      ) : allVideos.length === 0 ? (
        <div className="videos-empty">
          <span className="videos-empty-icon" aria-hidden="true">
            <FiFilm />
          </span>
          <h2>{t("emptyTitle")}</h2>
          <p>{t("emptyBody")}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setAddOpen(true)}
          >
            <FiPlus aria-hidden="true" />
            {t("emptyCta")}
          </button>
        </div>
      ) : videos.length === 0 ? (
        <div className="videos-empty">
          <span className="videos-empty-icon" aria-hidden="true">
            <FiHelpCircle />
          </span>
          <h2>{t("noResultsTitle")}</h2>
          <p>{t("noResultsBody")}</p>
          {hasFilters && (
            <button type="button" className="btn" onClick={clearFilters}>
              {t("clearFilters")}
            </button>
          )}
        </div>
      ) : (
        <div className="videos-grid">
          {videos.map((video) => (
            <VideoCard key={video.id} video={video} locale={locale} />
          ))}
        </div>
      )}

      {addOpen && (
        <AddVideoDialog
          onClose={() => setAddOpen(false)}
          onCreated={(video) => {
            setAddOpen(false);
            router.push(videoWatchHref(video.youtubeId));
          }}
        />
      )}
    </>
  );
}
