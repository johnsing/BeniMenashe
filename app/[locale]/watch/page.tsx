import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { isYouTubeId } from "@/lib/videos";
import VideoWatch from "@/components/Videos/VideoWatch";

type WatchSearchParams = {
  nm?: string | string[];
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "Social.videos.watch",
  });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default async function WatchPage({
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<WatchSearchParams>;
}) {
  const query = await searchParams;
  const youtubeId = Array.isArray(query.nm) ? query.nm[0] : query.nm;
  if (!youtubeId || !isYouTubeId(youtubeId)) notFound();

  return (
    <div className="page-shell">
      <main className="videos-page">
        <VideoWatch youtubeId={youtubeId} />
      </main>
    </div>
  );
}
