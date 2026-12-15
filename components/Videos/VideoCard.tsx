"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { FiPlay } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import Avatar from "@/components/Social/Avatar";
import { avatarHue, relativeTime } from "@/lib/format";
import {
  videoThumbnail,
  videoWatchHref,
  type Video,
} from "@/lib/videos";

export default function VideoCard({
  video,
  locale,
}: {
  video: Video;
  locale: string;
}) {
  const t = useTranslations("Social.videos");

  return (
    <Link
      href={videoWatchHref(video.youtubeId)}
      className="videos-card"
      aria-label={`${t("playVideo")}: ${video.title}`}
    >
      <span className="videos-card-thumb">
        <Image
          src={videoThumbnail(video.youtubeId)}
          alt=""
          fill
          sizes="(min-width: 1240px) 360px, (min-width: 760px) 50vw, 100vw"
          className="videos-card-img"
        />
        <span className="videos-card-shade" aria-hidden="true" />
        <span className="videos-card-play" aria-hidden="true">
          <FiPlay />
        </span>
      </span>

      <span className="videos-card-body">
        {video.tags.length > 0 && (
          <span className="videos-card-tags">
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
          </span>
        )}

        <span className="videos-card-title" dir="auto">
          {video.title}
        </span>

        <span className="videos-card-speaker">
          <Avatar
            name={video.speaker || t("community")}
            username={video.speaker || "community"}
            size={24}
          />
          <span dir="auto">{video.speaker || t("community")}</span>
        </span>

        {video.description && (
          <span className="videos-card-desc" dir="auto">
            {video.description}
          </span>
        )}

        <span className="videos-card-foot">
          <span>{relativeTime(video.createdAt, locale)}</span>
        </span>
      </span>
    </Link>
  );
}
