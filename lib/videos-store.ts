"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  isYouTubeId,
  type AddVideoResult,
  type Video,
} from "@/lib/videos";

type VideoRow = {
  id: string;
  youtube_id: string;
  title: string;
  speaker: string | null;
  description: string | null;
  tags: string[] | null;
  created_at: string;
};

export type VideosSnapshot = {
  status: "loading" | "ready" | "error";
  videos: Video[];
  error: string | null;
};

const VIDEO_COLUMNS =
  "id, youtube_id, title, speaker, description, tags, created_at";

const SERVER_SNAPSHOT: VideosSnapshot = {
  status: "loading",
  videos: [],
  error: null,
};

let snapshot: VideosSnapshot = SERVER_SNAPSHOT;
let loaded = false;
let loadPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

function errorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return String(error);
}

function mapVideoRow(row: VideoRow): Video {
  const createdAt = Date.parse(row.created_at);

  return {
    id: row.id,
    youtubeId: row.youtube_id,
    title: row.title,
    speaker: row.speaker ?? "",
    description: row.description ?? "",
    tags: Array.isArray(row.tags) ? row.tags : [],
    createdAt: Number.isFinite(createdAt) ? createdAt : Date.now(),
  };
}

function emit(next: VideosSnapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}

function subscribeToVideos(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getVideosSnapshot(): VideosSnapshot {
  return snapshot;
}

function getServerVideosSnapshot(): VideosSnapshot {
  return SERVER_SNAPSHOT;
}

export function loadVideos(force = false): Promise<void> {
  if (loaded && !force) return Promise.resolve();
  if (loadPromise) return loadPromise;

  if (!loaded || snapshot.videos.length === 0) {
    emit({ ...snapshot, status: "loading", error: null });
  }

  loadPromise = (async () => {
    try {
      const { data, error } = await createClient()
        .from("videos")
        .select(VIDEO_COLUMNS)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const videos = ((data ?? []) as VideoRow[]).map(mapVideoRow);
      loaded = true;
      emit({ status: "ready", videos, error: null });
    } catch (error) {
      console.error("Failed to load videos", error);
      emit({ ...snapshot, status: "error", error: errorMessage(error) });
    } finally {
      loadPromise = null;
    }
  })();

  return loadPromise;
}

export function refreshVideos(): Promise<void> {
  return loadVideos(true);
}

export function useVideos(): VideosSnapshot {
  const current = useSyncExternalStore(
    subscribeToVideos,
    getVideosSnapshot,
    getServerVideosSnapshot,
  );

  useEffect(() => {
    void loadVideos();
  }, []);

  return current;
}

export async function addVideo(input: {
  youtubeId: string;
  title: string;
  speaker: string;
  description: string;
  tags: string[];
}): Promise<AddVideoResult> {
  const youtubeId = input.youtubeId.trim();
  const title = input.title.trim();
  const speaker = input.speaker.trim();
  const description = input.description.trim();
  const tags = input.tags
    .map((tag) => tag.trim().replace(/^#/, "").slice(0, 24))
    .filter(Boolean)
    .slice(0, 4);

  if (
    !isYouTubeId(youtubeId) ||
    title.length < 3 ||
    title.length > 120 ||
    speaker.length > 80 ||
    description.length > 800
  ) {
    return { ok: false, reason: "invalid" };
  }

  try {
    const { data, error } = await createClient()
      .from("videos")
      .insert({
        youtube_id: youtubeId,
        title,
        speaker,
        description,
        tags,
      })
      .select(VIDEO_COLUMNS)
      .single();

    if (error) {
      if (error.code === "23505") {
        return { ok: false, reason: "duplicate" };
      }
      console.error("Failed to add video", error);
      return { ok: false, reason: "error" };
    }

    const video = mapVideoRow(data as VideoRow);
    loaded = true;
    emit({
      status: "ready",
      videos: [video, ...snapshot.videos.filter((item) => item.id !== video.id)],
      error: null,
    });

    return { ok: true, video };
  } catch (error) {
    console.error("Failed to add video", error);
    return { ok: false, reason: "error" };
  }
}
