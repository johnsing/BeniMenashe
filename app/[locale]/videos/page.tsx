// app/[locale]/videos/page.tsx — community video library
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getViewer } from "@/lib/auth";
import SocialShell from "@/components/Social/SocialShell";
import VideosBoard from "@/components/Videos/VideosBoard";
import "@/styles/videos.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social.videos" });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default async function VideosPage() {
  const viewer = await getViewer();

  return (
    <SocialShell viewer={viewer}>
      <main className="videos-page">
        <VideosBoard />
      </main>
    </SocialShell>
  );
}
