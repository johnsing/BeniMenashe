// app/[locale]/qa/[id]/page.tsx — a single Q&A question and its answers
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import QaDetail from "@/components/Qa/QaDetail";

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

  return (
    <div className="page-shell">
      <main className="qa-page">
        <QaDetail questionId={id} />
      </main>
    </div>
  );
}
