import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireViewer } from "@/lib/auth";
import { listPosts } from "@/lib/community";
import PostCard from "@/app/components/Social/PostCard";
import SocialShell from "@/app/components/Social/SocialShell";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social.bookmarks" });
  return { title: t("title") };
}

export default async function BookmarksPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const viewer = await requireViewer(locale);
  const t = await getTranslations("Social.bookmarks");
  const { posts } = listPosts({
    viewerId: viewer.id,
    bookmarkedBy: viewer.id,
    pageSize: 50,
  });

  return (
    <SocialShell viewer={viewer} showRail={false}>
      <section className="page-head">
        <div>
          <h1>{t("title")}</h1>
          <p className="muted">{t("subtitle")}</p>
        </div>
      </section>

      {posts.length === 0 ? (
        <div className="empty-state">
          <p>{t("empty")}</p>
          <Link href="/" className="btn btn-primary">
            {t("browse")}
          </Link>
        </div>
      ) : (
        <div className="feed-list">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} locale={locale} />
          ))}
        </div>
      )}
    </SocialShell>
  );
}
