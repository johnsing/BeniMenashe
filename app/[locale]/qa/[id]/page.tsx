import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getViewer } from "@/lib/auth";
import SocialShell from "@/components/Social/SocialShell";
import QaDetail from "@/components/Qa/QaDetail";
import "@/styles/qa.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social.qa" });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default async function QaQuestionPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { id } = await params;
  const viewer = await getViewer();

  return (
    <SocialShell viewer={viewer}>
      <main className="qa-page">
        <QaDetail questionId={id} viewerName={viewer?.name ?? null} />
      </main>
    </SocialShell>
  );
}
