import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getViewer } from "@/lib/auth";
import { listPosts } from "@/lib/community";
import PostCard from "@/app/components/Social/PostCard";
import SearchBox from "@/app/components/Social/SearchBox";
import SocialShell from "@/app/components/Social/SocialShell";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social.search" });
  return { title: t("title") };
}

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: SearchParams;
}) {
  const { locale } = await params;
  const query = await searchParams;
  const viewer = await getViewer();
  const t = await getTranslations("Social.search");
  const q = (first(query.q) ?? "").trim();

  const results = q
    ? listPosts({ query: q, viewerId: viewer?.id, pageSize: 20 })
    : { posts: [], hasMore: false };

  return (
    <SocialShell viewer={viewer}>
      <section className="page-head">
        <div>
          <h1>{t("title")}</h1>
          <p className="muted">{q ? t("results", { query: q }) : t("empty")}</p>
        </div>
      </section>

      <div className="search-page-box">
        <SearchBox defaultValue={q} />
      </div>

      {q && results.posts.length === 0 ? (
        <div className="empty-state">
          <p>{t("noResults", { query: q })}</p>
        </div>
      ) : (
        <div className="feed-list">
          {results.posts.map((post) => (
            <PostCard key={post.id} post={post} locale={locale} />
          ))}
        </div>
      )}
    </SocialShell>
  );
}
