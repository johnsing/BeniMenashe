import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { FiArrowLeft, FiArrowRight, FiEdit3 } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import { getViewer } from "@/lib/auth";
import { listPosts } from "@/lib/community";
import FeedTabs from "@/app/components/Social/FeedTabs";
import PostCard from "@/app/components/Social/PostCard";
import SocialShell from "@/app/components/Social/SocialShell";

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

  const tab = first(query.tab) === "following" ? "following" : "latest";
  const sort = first(query.sort) === "top" ? "top" : "latest";
  const page = Math.max(1, Number.parseInt(first(query.page) ?? "1", 10) || 1);

  const following = tab === "following";
  const canSeeFollowing = following && Boolean(viewer);

  const { posts, hasMore } =
    following && !viewer
      ? { posts: [], hasMore: false }
      : listPosts({
          viewerId: viewer?.id,
          sort,
          followingOf: following ? viewer?.id : undefined,
          page,
          pageSize: 10,
        });

  const heading = following ? t("following") : sort === "top" ? t("top") : t("latest");
  const active = following ? "following" : sort === "top" ? "top" : "latest";

  function pageHref(target: number) {
    const parts: string[] = [];
    if (following) parts.push("tab=following");
    if (sort === "top") parts.push("sort=top");
    if (target > 1) parts.push(`page=${target}`);
    return parts.length > 0 ? `/?${parts.join("&")}` : "/";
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

      <FeedTabs active={active} basePath="/" />

      <h2 className="sr-only">{heading}</h2>

      {following && !canSeeFollowing ? (
        <div className="empty-state">
          <p>{t("signInFollowing")}</p>
          <Link href="/login" className="btn btn-primary">
            {t("discover")}
          </Link>
        </div>
      ) : posts.length === 0 ? (
        <div className="empty-state">
          <p>{following ? t("emptyFollowing") : t("empty")}</p>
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
