import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { isYouTubeId } from "@/lib/videos";

export default async function LegacyVideoWatchPage({
  params,
}: {
  params: Promise<{ locale: string; youtubeId: string }>;
}) {
  const { locale, youtubeId } = await params;
  if (!isYouTubeId(youtubeId)) notFound();

  redirect({
    href: { pathname: "/watch", query: { nm: youtubeId } },
    locale,
  });
}
