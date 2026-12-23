// app/[locale]/videos/page.tsx — community video library
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import VideosBoard from "@/components/Videos/VideosBoard";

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

export default function VideosPage() {
  return (
    <div className="page-shell">
      <main className="videos-page">
        <VideosBoard />
      </main>
    </div>
  );
}
