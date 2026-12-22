import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { FiArrowLeft, FiArrowRight, FiEdit3 } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import { getViewer } from "@/lib/auth";
import { listPosts } from "@/lib/community";
import FeedTabs from "@/components/Social/FeedTabs";
import PostCard from "@/components/Social/PostCard";
import SocialShell from "@/components/Social/SocialShell";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social.feed" });
  return { title: t("title") };
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: SearchParams;
}) {
  const { locale } = await params;
  const query = await searchParams;
  const viewer = await getViewer();
  const t = await getTranslations("Social.feed");
  const navT = await getTranslations("Social.nav");

  const page = Math.max(1, Number.parseInt(first(query.page) ?? "1", 10) || 1);

  const { posts, hasMore } = listPosts({
    viewerId: viewer?.id,
    page,
    pageSize: 10,
  });

  function pageHref(target: number) {
    return target > 1 ? `/?page=${target}` : "/";
  }

  return (
    <SocialShell viewer={viewer}>
      <section className="feed-head">
        <div>
          <h1>{t("title")}</h1>
          <p className="muted">{t("subtitle")}</p>
        </div>
        {viewer ? (
          <Link href="/write" className="btn btn-primary btn-sm">
            <FiEdit3 aria-hidden="true" />
            <span>{navT("write")}</span>
          </Link>
        ) : (
          <Link href="/signup" className="btn btn-primary btn-sm">
            {t("discover")}
          </Link>
        )}
      </section>

      <FeedTabs />

      <h2 className="sr-only">{t("latest")}</h2>

      {posts.length === 0 ? (
        <div className="empty-state">
          <p>{t("empty")}</p>
          <Link href="/explore" className="btn">
            {t("discover")}
          </Link>
        </div>
      ) : (
        <div className="feed-list">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} locale={locale} />
          ))}
        </div>
      )}

      {(page > 1 || hasMore) && (
        <nav className="pager" aria-label={t("sortLabel")}>
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="btn btn-ghost btn-sm">
              <FiArrowLeft aria-hidden="true" className="dir-icon" />
              {t("newer")}
            </Link>
          ) : (
            <span />
          )}
          <span className="muted">{t("page", { page })}</span>
          {hasMore ? (
            <Link href={pageHref(page + 1)} className="btn btn-ghost btn-sm">
              {t("older")}
              <FiArrowRight aria-hidden="true" className="dir-icon" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </SocialShell>
  );
}
