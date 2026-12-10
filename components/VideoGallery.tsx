"use client";

import { useState } from "react";
import Image from "next/image";
import { FiPlay, FiShield } from "react-icons/fi";

interface Video {
  id: string;
  title: string;
  speaker: string;
  tag: string;
  description: string;
  poster: "maxresdefault" | "hqdefault";
}

const videos: Video[] = [
  {
    id: "JHeBK-2JDz0",
    title: "The Jewish Holiday of Sukkot, What is It?",
    speaker: "Jewish Learning Institute",
    tag: "Sukkot",
    description:
      "A clear introduction to the Festival of Booths — what we celebrate and why.",
    poster: "maxresdefault",
  },
  {
    id: "wVw6_c2el2M",
    title: "Sukkot: What Does This Jewish Holiday Mean?",
    speaker: "Rabbi Jason Sobel Official",
    tag: "Sukkot",
    description:
      "The meaning of Sukkot and its connection to the journey through the wilderness.",
    poster: "maxresdefault",
  },
  {
    id: "RhbCrWsft0Q",
    title: "Every Jewish Holiday, Explained",
    speaker: "People Of The Book",
    tag: "Holidays",
    description:
      "A tour of the Jewish calendar and the stories behind the festivals.",
    poster: "hqdefault",
  },
  {
    id: "6mmZDYogjCk",
    title: "What is Purim? An introduction to the Jewish holiday",
    speaker: "BimBam",
    tag: "Purim",
    description: "The story of Esther, the Megillah, and the customs of Purim.",
    poster: "maxresdefault",
  },
];

function thumbnailUrl(id: string, size: "maxresdefault" | "hqdefault") {
  return `https://i.ytimg.com/vi/${id}/${size}.jpg`;
}

export default function VideoGallery() {
  const [activeId, setActiveId] = useState(videos[0].id);
  const [isPlaying, setIsPlaying] = useState(false);

  const activeVideo = videos.find((video) => video.id === activeId) ?? videos[0];

  function selectVideo(id: string) {
    if (id === activeId) return;
    setActiveId(id);
    setIsPlaying(false);
  }

  return (
    // The media page copy is English and the video metadata is English, so
    // keep the whole region LTR even when the surrounding UI is Hebrew (RTL).
    <main className="videos-page" dir="ltr">
      <div className="videos-shell">
        <header className="videos-hero">
          <p className="videos-kicker">Beit Midrash · Media</p>
          <h1>Videos</h1>
          <p className="videos-intro">
            Torah and holiday teachings — watch, learn, and share.
          </p>
        </header>

        <section className="videos-stage" aria-label="Video collection">
          <div className="videos-feature">
            <div className="videos-screen">
              {isPlaying ? (
                <iframe
                  className="videos-iframe"
                  src={`https://www.youtube-nocookie.com/embed/${activeVideo.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                  title={activeVideo.title}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              ) : (
                <button
                  type="button"
                  className="videos-poster"
                  onClick={() => setIsPlaying(true)}
                  aria-label={`Play ${activeVideo.title}`}
                >
                  <Image
                    src={thumbnailUrl(activeVideo.id, activeVideo.poster)}
                    alt=""
                    fill
                    sizes="(min-width: 900px) 720px, 100vw"
                    className="videos-poster-img"
                  />
                  <span className="videos-poster-shade" aria-hidden="true" />
                  <span className="videos-play" aria-hidden="true">
                    <FiPlay />
                  </span>
                  <span className="videos-poster-caption">
                    <span>{activeVideo.tag}</span>
                    <strong>{activeVideo.title}</strong>
                  </span>
                </button>
              )}
            </div>

            <div className="videos-feature-meta">
              <div>
                <span className="videos-tag">{activeVideo.tag}</span>
                <h2>{activeVideo.title}</h2>
                <p className="videos-speaker">{activeVideo.speaker}</p>
              </div>
              <p className="videos-desc">{activeVideo.description}</p>
            </div>
          </div>

          <aside className="videos-playlist" aria-label="All videos">
            <div className="videos-playlist-head">
              <span>Collection</span>
              <span className="videos-count">{videos.length} videos</span>
            </div>

            <div className="videos-list">
              {videos.map((video, index) => {
                const isActive = video.id === activeVideo.id;

                return (
                  <button
                    key={video.id}
                    type="button"
                    className={
                      isActive
                        ? "videos-list-item is-active"
                        : "videos-list-item"
                    }
                    onClick={() => selectVideo(video.id)}
                    aria-pressed={isActive}
                  >
                    <span className="videos-list-thumb">
                      <Image
                        src={thumbnailUrl(video.id, "hqdefault")}
                        alt=""
                        width={160}
                        height={90}
                        sizes="96px"
                      />
                    </span>
                    <span className="videos-list-copy">
                      <small>{video.tag}</small>
                      <strong>{video.title}</strong>
                      <span>{video.speaker}</span>
                    </span>
                    <span className="videos-list-index" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="videos-privacy">
              <FiShield aria-hidden="true" />
              <span>
                Privacy-enhanced playback via youtube-nocookie.com. No tracking
                cookies until you press play.
              </span>
            </p>
          </aside>
        </section>
      </div>
    </main>
  );
}
