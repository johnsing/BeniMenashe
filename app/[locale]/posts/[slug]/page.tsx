import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { FiClock, FiEdit3 } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import { getViewer } from "@/lib/auth";
import {
  getComments,
  getPostBySlug,
  getProfile,
  listPosts,
} from "@/lib/community";
import { formatDate, relativeTime } from "@/lib/format";
import Avatar from "@/app/components/Social/Avatar";
import BookmarkButton from "@/app/components/Social/BookmarkButton";
import CommentForm from "@/app/components/Social/CommentForm";
import DeleteCommentButton from "@/app/components/Social/DeleteCommentButton";
import DeletePostButton from "@/app/components/Social/DeletePostButton";
import FollowButton from "@/app/components/Social/FollowButton";
import Markdown from "@/app/components/Social/Markdown";
import PostCard from "@/app/components/Social/PostCard";
import ReactionButton from "@/app/components/Social/ReactionButton";
import ShareButton from "@/app/components/Social/ShareButton";
import SocialShell from "@/app/components/Social/SocialShell";
import TagChip from "@/app/components/Social/TagChip";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};

  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
    },
  };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const viewer = await getViewer();
  const post = getPostBySlug(slug, viewer?.id);
  if (!post) notFound();

  const t = await getTranslations("Social.post");
  const feed = await getTranslations("Social.feed");
  const profileT = await getTranslations("Social.profile");
  const authT = await getTranslations("Social.auth");
  const comments = getComments(post.id);
  const author = getProfile(post.author.username, viewer?.id);
  const isOwner = viewer?.id === post.author.id;
  const more = listPosts({
    authorId: post.author.id,
    viewerId: viewer?.id,
    pageSize: 4,
  }).posts.filter((item) => item.id !== post.id);

  const edited = post.updatedAt - post.createdAt > 60_000;

  return (
    <SocialShell viewer={viewer}>
      <article className="post-detail">
        <nav className="crumbs" aria-label={t("backToFeed")}>
          <Link href="/">{feed("title")}</Link>
          {post.tags[0] && (
            <>
              <span aria-hidden="true">/</span>
              <Link href={`/tags/${post.tags[0]}`}>#{post.tags[0]}</Link>
            </>
          )}
        </nav>

        <header className="post-detail-head">
          {post.tags.length > 0 && (
            <div className="post-card-tags">
              {post.tags.map((tag) => (
                <TagChip key={tag} tag={tag} />
              ))}
            </div>
          )}
          <h1>{post.title}</h1>
          <div className="post-detail-author">
            <Avatar
              name={post.author.name}
              username={post.author.username}
              size={44}
            />
            <div className="post-detail-author-copy">
              <div>
                <Link href={`/u/${post.author.username}`}>
                  {post.author.name}
                </Link>
                <span className="muted"> @{post.author.username}</span>
              </div>
              <div className="post-detail-meta muted">
                <time dateTime={new Date(post.createdAt).toISOString()}>
                  {formatDate(post.createdAt, locale)}
                </time>
                <span aria-hidden="true">·</span>
                <span>
                  <FiClock aria-hidden="true" />{" "}
                  {t("minRead", { count: post.readingMinutes })}
                </span>
              </div>
            </div>
            {!isOwner && author && (
              <FollowButton
                username={author.username}
                initialFollowed={author.followed}
                size="sm"
              />
            )}
          </div>
        </header>

        <div className="post-actions">
          <ReactionButton
            postId={post.id}
            initialReacted={post.reacted}
            initialCount={post.reactionCount}
          />
          <BookmarkButton
            postId={post.id}
            initialBookmarked={post.bookmarked}
            withLabel
          />
          <ShareButton />
          {isOwner && (
            <div className="post-actions-owner">
              <Link href={`/posts/${post.slug}/edit`} className="action-btn">
                <FiEdit3 aria-hidden="true" />
                <span>{t("edit")}</span>
              </Link>
              <DeletePostButton postId={post.id} />
            </div>
          )}
        </div>

        <Markdown>{post.body}</Markdown>

        {edited && (
          <p className="post-updated muted">
            {t("updated", { date: formatDate(post.updatedAt, locale) })}
          </p>
        )}

        {post.tags.length > 0 && (
          <div className="post-footer">
            <span className="muted">{t("relatedTags")}</span>
            <div className="post-card-tags">
              {post.tags.map((tag) => (
                <TagChip key={tag} tag={tag} />
              ))}
            </div>
          </div>
        )}

        {author && (
          <section className="author-card" aria-label={t("author")}>
            <Avatar
              name={author.name}
              username={author.username}
              size={64}
            />
            <div className="author-card-copy">
              <p className="rail-kicker">{t("author")}</p>
              <Link href={`/u/${author.username}`} className="author-card-name">
                {author.name}
              </Link>
              <p className="muted">{author.bio || `@${author.username}`}</p>
              <div className="author-card-stats muted">
                <span>
                  <strong>{author.postCount}</strong> {profileT("posts")}
                </span>
                <span>
                  <strong>{author.followerCount}</strong>{" "}
                  {profileT("followers")}
                </span>
              </div>
            </div>
            {!isOwner && (
              <FollowButton
                username={author.username}
                initialFollowed={author.followed}
              />
            )}
          </section>
        )}

        <section className="comments" aria-labelledby="comments-title">
          <h2 id="comments-title">
            {t("discussion")}{" "}
            <span className="muted">({comments.length})</span>
          </h2>

          {comments.length === 0 ? (
            <p className="muted">{t("noComments")}</p>
          ) : (
            <ol className="comment-list">
              {comments.map((comment) => (
                <li key={comment.id} className="comment">
                  <Avatar
                    name={comment.author.name}
                    username={comment.author.username}
                    size={36}
                  />
                  <div className="comment-body">
                    <div className="comment-head">
                      <Link href={`/u/${comment.author.username}`}>
                        {comment.author.name}
                      </Link>
                      <span className="muted">
                        {relativeTime(comment.createdAt, locale)}
                      </span>
                      {viewer?.id === comment.author.id && (
                        <DeleteCommentButton commentId={comment.id} />
                      )}
                    </div>
                    <p>{comment.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {viewer ? (
            <CommentForm postId={post.id} />
          ) : (
            <div className="comment-signin">
              <p className="muted">{t("signInToComment")}</p>
              <Link href="/login" className="btn btn-primary btn-sm">
                {authT("signIn")}
              </Link>
            </div>
          )}
        </section>
      </article>

      {more.length > 0 && (
        <section className="more-posts" aria-labelledby="more-posts-title">
          <h2 id="more-posts-title">
            {t("moreFrom", { name: post.author.name })}
          </h2>
          <div className="feed-list">
            {more.map((item) => (
              <PostCard key={item.id} post={item} locale={locale} />
            ))}
          </div>
        </section>
      )}
    </SocialShell>
  );
}
