// lib/videos.ts — client-side video library store (clean slate, versioned)

export type Video = {
  id: string;
  youtubeId: string;
  title: string;
  speaker: string;
  description: string;
  tags: string[];
  createdAt: number;
};

export type VideoStore = {
  videos: Video[];
};

export type AddVideoResult =
  | { ok: true; video: Video }
  | { ok: false; reason: "invalid" | "duplicate" };

const STORAGE_KEY = "n-menashe:videos:v2";
const VIDEO_STORAGE_CHANGE = "videos-storage-change";

/** Old demo/video keys are deliberately removed so nothing legacy survives. */
const LEGACY_STORAGE_KEYS = ["n-menashe:videos", "n-menashe:videos:v1"];

const EMPTY_STORE: VideoStore = { videos: [] };
const EMPTY_SNAPSHOT = JSON.stringify(EMPTY_STORE);

let cachedSnapshot: string | null = null;

const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isVideo(value: unknown): value is Video {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.youtubeId === "string" &&
    YOUTUBE_ID_PATTERN.test(value.youtubeId) &&
    typeof value.title === "string" &&
    typeof value.speaker === "string" &&
    typeof value.description === "string" &&
    typeof value.createdAt === "number" &&
    Number.isFinite(value.createdAt) &&
    Array.isArray(value.tags)
  );
}

function normalizeVideo(video: Video): Video {
  return {
    ...video,
    title: video.title.trim().slice(0, 120),
    speaker: video.speaker.trim().slice(0, 80),
    description: video.description.trim().slice(0, 800),
    tags: video.tags
      .filter((tag): tag is string => typeof tag === "string")
      .map((tag) => tag.trim().slice(0, 24))
      .filter(Boolean)
      .slice(0, 4),
  };
}

function normalizeStore(value: unknown): VideoStore {
  if (!isRecord(value) || !Array.isArray(value.videos)) return { videos: [] };

  const seen = new Set<string>();
  const videos: Video[] = [];

  for (const entry of value.videos) {
    if (!isVideo(entry)) continue;
    if (seen.has(entry.youtubeId)) continue;
    seen.add(entry.youtubeId);
    videos.push(normalizeVideo(entry));
  }

  return { videos };
}

function purgeLegacyStorage() {
  if (typeof window === "undefined") return;
  try {
    for (const key of LEGACY_STORAGE_KEYS) window.localStorage.removeItem(key);
  } catch {
    // Private mode or blocked storage: nothing to clean up.
  }
}

purgeLegacyStorage();

export function loadVideoStore(): VideoStore {
  if (typeof window === "undefined") return { videos: [] };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { videos: [] };
    return normalizeStore(JSON.parse(raw));
  } catch {
    return { videos: [] };
  }
}

function saveVideoStore(store: VideoStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Private mode: the UI still works for the current render.
  }
}

/** Stable snapshot for useSyncExternalStore. */
export function getVideosSnapshot(): string {
  if (cachedSnapshot === null) cachedSnapshot = JSON.stringify(loadVideoStore());
  return cachedSnapshot;
}

/** Server and first-hydration snapshot: no browser storage exists yet. */
export function getServerVideosSnapshot(): string {
  return EMPTY_SNAPSHOT;
}

export function subscribeToVideos(onStoreChange: () => void): () => void {
  const onChange = () => {
    cachedSnapshot = null;
    onStoreChange();
  };

  window.addEventListener("storage", onChange);
  window.addEventListener(VIDEO_STORAGE_CHANGE, onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(VIDEO_STORAGE_CHANGE, onChange);
  };
}

function publishVideosChange(): void {
  if (typeof window === "undefined") return;
  cachedSnapshot = null;
  window.dispatchEvent(new Event(VIDEO_STORAGE_CHANGE));
}

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `v-${crypto.randomUUID()}`;
  }
  return `v-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Accept a full YouTube URL or a bare 11-character video ID. */
export function parseYouTubeId(input: string): string | null {
  const value = input.trim();
  if (!value) return null;
  if (YOUTUBE_ID_PATTERN.test(value)) return value;

  try {
    const url = new URL(
      /^https?:\/\//i.test(value) ? value : `https://${value}`,
    );
    const host = url.hostname.replace(/^www\./i, "").toLowerCase();
    let candidate: string | null = null;

    if (host === "youtu.be") {
      candidate = url.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (
      host === "youtube.com" ||
      host.endsWith(".youtube.com") ||
      host === "youtube-nocookie.com" ||
      host.endsWith(".youtube-nocookie.com")
    ) {
      if (url.pathname === "/watch") {
        candidate = url.searchParams.get("v");
      } else {
        const parts = url.pathname.split("/").filter(Boolean);
        if (["embed", "shorts", "live", "v"].includes(parts[0] ?? "")) {
          candidate = parts[1] ?? null;
        }
      }
    }

    return candidate && YOUTUBE_ID_PATTERN.test(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

export function videoThumbnail(youtubeId: string): string {
  return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
}

export function addVideo(input: {
  url: string;
  title: string;
  speaker: string;
  description: string;
  tags: string[];
}): AddVideoResult {
  const youtubeId = parseYouTubeId(input.url);
  if (!youtubeId) return { ok: false, reason: "invalid" };

  const store = loadVideoStore();
  if (store.videos.some((video) => video.youtubeId === youtubeId)) {
    return { ok: false, reason: "duplicate" };
  }

  const video: Video = {
    id: makeId(),
    youtubeId,
    title: input.title.trim().slice(0, 120),
    speaker: input.speaker.trim().slice(0, 80),
    description: input.description.trim().slice(0, 800),
    tags: input.tags.slice(0, 4),
    createdAt: Date.now(),
  };

  store.videos.unshift(video);
  saveVideoStore(store);
  publishVideosChange();
  return { ok: true, video };
}

export function removeVideo(videoId: string): boolean {
  const store = loadVideoStore();
  const next = store.videos.filter((video) => video.id !== videoId);
  if (next.length === store.videos.length) return false;

  saveVideoStore({ videos: next });
  publishVideosChange();
  return true;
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
