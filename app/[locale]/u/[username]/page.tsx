import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { FiSettings } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import { getViewer } from "@/lib/auth";
import { getProfile, listPosts } from "@/lib/community";
import { formatDate } from "@/lib/format";
import Avatar from "@/app/components/Social/Avatar";
import FollowButton from "@/app/components/Social/FollowButton";
import PostCard from "@/app/components/Social/PostCard";
import SocialShell from "@/app/components/Social/SocialShell";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const profile = getProfile(username);
  if (!profile) return {};
  return {
    title: profile.name,
    description: profile.bio || `@${profile.username}`,
  };
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ locale: string; username: string }>;
}) {
  const { locale, username } = await params;
  const viewer = await getViewer();
  const profile = getProfile(username, viewer?.id);
  if (!profile) notFound();

  const t = await getTranslations("Social.profile");
  const feedT = await getTranslations("Social.feed");
  const isSelf = viewer?.id === profile.id;
  const { posts } = listPosts({
    authorId: profile.id,
    viewerId: viewer?.id,
    pageSize: 50,
  });

  return (
    <SocialShell viewer={viewer} showRail={false}>
      <section className="profile-head">
        <Avatar name={profile.name} username={profile.username} size={88} />
        <div className="profile-copy">
          <h1>{profile.name}</h1>
          <p className="muted">@{profile.username}</p>
          {profile.bio && <p className="profile-bio">{profile.bio}</p>}
          <p className="profile-meta muted">
            {t("joined", { date: formatDate(profile.createdAt, locale) })}
          </p>
          <div className="profile-stats">
            <span>
              <strong>{profile.postCount}</strong> {t("posts")}
            </span>
            <span>
              <strong>{profile.reactionCount}</strong> {t("reactions")}
            </span>
            <span>
              <strong>{profile.followerCount}</strong> {t("followers")}
            </span>
            <span>
              <strong>{profile.followingCount}</strong> {t("following")}
            </span>
          </div>
        </div>
        <div className="profile-action">
          {isSelf ? (
            <Link href="/settings" className="btn btn-sm">
              <FiSettings aria-hidden="true" />
              {t("editProfile")}
            </Link>
          ) : (
            <FollowButton
              username={profile.username}
              initialFollowed={profile.followed}
              refreshOnChange
            />
          )}
        </div>
      </section>

      <section className="profile-posts">
        <h2>
          {isSelf
            ? feedT("myPosts")
            : t("allPosts", { name: profile.name })}
        </h2>
        {posts.length === 0 ? (
          <div className="empty-state">
            <p>{t("empty")}</p>
            {isSelf && (
              <Link href="/write" className="btn btn-primary">
                {feedT("writeFirst")}
              </Link>
            )}
          </div>
        ) : (
          <div className="feed-list">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} locale={locale} />
            ))}
          </div>
        )}
      </section>
    </SocialShell>
  );
}
