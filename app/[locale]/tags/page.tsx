import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getViewer } from "@/lib/auth";
import { getTags } from "@/lib/community";
import SocialShell from "@/app/components/Social/SocialShell";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social.tags" });
  return { title: t("title") };
}

export default async function TagsPage() {
  const viewer = await getViewer();
  const t = await getTranslations("Social.tags");
  const tags = getTags(100);

  return (
    <SocialShell viewer={viewer}>
      <section className="page-head">
        <div>
          <h1>{t("title")}</h1>
          <p className="muted">{t("subtitle")}</p>
        </div>
      </section>

      {tags.length === 0 ? (
        <div className="empty-state">
          <p>{t("empty")}</p>
          <Link href="/write" className="btn btn-primary">
            {t("title")}
          </Link>
        </div>
      ) : (
        <div className="tag-grid">
          {tags.map((tag) => (
            <Link key={tag.tag} href={`/tags/${tag.tag}`} className="tag-card">
              <span className="tag-card-name">#{tag.tag}</span>
              <span className="tag-card-count muted">
                {t("count", { count: tag.count })}
              </span>
            </Link>
          ))}
        </div>
      )}
    </SocialShell>
  );
}
