// lib/videos.ts — shared video types and pure helpers

export type Video = {
  id: string;
  youtubeId: string;
  title: string;
  speaker: string;
  description: string;
  tags: string[];
  createdAt: number;
};

export type AddVideoResult =
  | { ok: true; video: Video }
  | { ok: false; reason: "invalid" | "duplicate" | "error" };

const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export function isYouTubeId(value: string): boolean {
  return YOUTUBE_ID_PATTERN.test(value.trim());
}

export function videoThumbnail(youtubeId: string): string {
  return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
}

export function videoWatchHref(youtubeId: string): string {
  return `/watch?nm=${encodeURIComponent(youtubeId)}`;
}

/**
 * Privacy-enhanced embed. `rel=0` keeps related videos limited to the same
 * channel, and the watch page never renders a related-video list.
 */
export function videoEmbedUrl(youtubeId: string, autoplay = false): string {
  const params = new URLSearchParams({
    rel: "0",
    modestbranding: "1",
    playsinline: "1",
    iv_load_policy: "3",
  });
  if (autoplay) params.set("autoplay", "1");
  return `https://www.youtube-nocookie.com/embed/${youtubeId}?${params.toString()}`;
}

export function sanitizeVideoTags(value: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];

  for (const part of value.split(",")) {
    const tag = part.trim().replace(/^#/, "").replace(/\s+/g, " ");
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag.slice(0, 24));
    if (tags.length === 4) break;
  }

  return tags;
}
