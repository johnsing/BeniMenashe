import { getTranslations } from "next-intl/server";
import { FiHeart, FiMessageSquare, FiClock } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import Avatar from "./Avatar";
import TagChip from "./TagChip";
import type { FeedPost } from "@/lib/community";
import { relativeTime } from "@/lib/format";

export default async function PostCard({
  post,
  locale,
}: {
  post: FeedPost;
  locale: string;
}) {
  const t = await getTranslations("Social.post");

  return (
    <article className="post-card">
      <div className="post-card-author">
        <Avatar name={post.author.name} username={post.author.username} size={32} />
        <div className="post-card-author-copy">
          <Link
            href={`/u/${post.author.username}`}
            className="post-card-author-name"
          >
            {post.author.name}
          </Link>
          <span className="post-card-date">
            {relativeTime(post.createdAt, locale)}
          </span>
        </div>
      </div>

      <Link href={`/posts/${post.slug}`} className="post-card-title-link">
        <h2 className="post-card-title">{post.title}</h2>
      </Link>

      <p className="post-card-excerpt">{post.excerpt}</p>

      {post.tags.length > 0 && (
        <div className="post-card-tags">
          {post.tags.slice(0, 4).map((tag) => (
            <TagChip key={tag} tag={tag} />
          ))}
        </div>
      )}

      <div className="post-card-footer">
        <span className="post-card-stat" title={t("reactions", { count: post.reactionCount })}>
          <FiHeart aria-hidden="true" /> {post.reactionCount}
        </span>
        <span className="post-card-stat" title={t("comments", { count: post.commentCount })}>
          <FiMessageSquare aria-hidden="true" /> {post.commentCount}
        </span>
        <span className="post-card-stat post-card-read">
          <FiClock aria-hidden="true" /> {t("minRead", { count: post.readingMinutes })}
        </span>
        <Link href={`/posts/${post.slug}`} className="post-card-more">
          {t("readMore")}
        </Link>
      </div>
    </article>
  );
}
