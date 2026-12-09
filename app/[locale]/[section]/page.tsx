import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

const SECTIONS = {
  history: "history",
  yeshiva: "yeshiva",
  midrasha: "midrasha",
  "yeshiva-boys": "yeshivaBoys",
  scholarships: "scholarships",
  aliyah: "aliyah",
  soldiers: "soldiers",
  festivals: "festivals",
  halakha: "halakha",
  kids: "kids",
} as const;

type SectionSlug = keyof typeof SECTIONS;

export function generateStaticParams() {
  return (Object.keys(SECTIONS) as SectionSlug[]).map((section) => ({
    section,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; section: string }>;
}): Promise<Metadata> {
  const { locale, section } = await params;
  const key = SECTIONS[section as SectionSlug];
  if (!key) return {};

  const t = await getTranslations({ locale, namespace: "Portal" });
  return { title: t(key) };
}

export default async function SectionPage({
  params,
}: {
  params: Promise<{ locale: string; section: string }>;
}) {
  const { locale, section } = await params;
  const key = SECTIONS[section as SectionSlug];

  if (!key) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "Portal" });
  const nav = await getTranslations({ locale, namespace: "Nav" });

  return (
    <main className="portal">
      <div className="portal-container">
        <div className="portal-section">
          <Link href="/" className="portal-back">
            <span className="portal-back-arrow" aria-hidden="true">
              ←
            </span>{" "}
            {nav("home")}
          </Link>
          <h1>{t(key)}</h1>
        </div>
      </div>
    </main>
  );
}
