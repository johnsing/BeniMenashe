// app/[locale]/qa/page.tsx — community Q&A feed
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import QaBoard from "@/components/Qa/QaBoard";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social.qa" });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default function QaPage() {
  return (
    <div className="page-shell">
      <main className="qa-page">
        <QaBoard />
      </main>
    </div>
  );
}
