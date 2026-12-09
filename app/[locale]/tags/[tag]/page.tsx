import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getViewer } from "@/lib/auth";
import { listPosts } from "@/lib/community";
import { normalizeTag } from "@/lib/slug";
import FeedTabs from "@/app/components/Social/FeedTabs";
import PostCard from "@/app/components/Social/PostCard";
import SocialShell from "@/app/components/Social/SocialShell";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; tag: string }>;
}): Promise<Metadata> {
  const { tag } = await params;
  return { title: `#${tag}` };
}

export default async function TagPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; tag: string }>;
  searchParams: SearchParams;
}) {
  const { locale, tag } = await params;
  const cleanTag = normalizeTag(tag);
  if (!cleanTag) notFound();

  const query = await searchParams;
  const viewer = await getViewer();
  const t = await getTranslations("Social.feed");
  const tagsT = await getTranslations("Social.tags");

  const sort = first(query.sort) === "top" ? "top" : "latest";
  const page = Math.max(1, Number.parseInt(first(query.page) ?? "1", 10) || 1);
  const { posts, hasMore } = listPosts({
    tag: cleanTag,
    sort,
    viewerId: viewer?.id,
    page,
    pageSize: 10,
  });

  return (
    <SocialShell viewer={viewer}>
      <section className="page-head">
        <div>
          <h1>#{cleanTag}</h1>
          <p className="muted">{tagsT("subtitle")}</p>
        </div>
      </section>

      <FeedTabs
        active={sort === "top" ? "top" : "latest"}
        basePath={`/tags/${cleanTag}`}
        tag={cleanTag}
        showFollowing={false}
      />

      {posts.length === 0 ? (
        <div className="empty-state">
          <p>{t("emptyTag")}</p>
        </div>
      ) : (
        <div className="feed-list">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} locale={locale} />
          ))}
        </div>
      )}

      {hasMore && (
        <nav className="pager">
          <span />
          <span className="muted">{t("page", { page })}</span>
          <Link
            href={`/tags/${cleanTag}?sort=${sort}&page=${page + 1}`}
            className="btn btn-ghost btn-sm"
          >
            {t("older")}
          </Link>
        </nav>
      )}
    </SocialShell>
  );
}
