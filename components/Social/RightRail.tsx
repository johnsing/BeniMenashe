import { getTranslations } from "next-intl/server";
import { FiUsers, FiFileText, FiHeart } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import type { Viewer } from "@/lib/auth";
import {
  getCommunityStats,
  getSuggestedUsers,
  getTags,
} from "@/lib/community";
import Avatar from "./Avatar";
import FollowButton from "./FollowButton";
import TagChip from "./TagChip";

export default async function RightRail({ viewer }: { viewer: Viewer | null }) {
  const t = await getTranslations("Social");
  const tags = getTags(6);
  const people = getSuggestedUsers(viewer?.id, 3);
  const stats = getCommunityStats();

  return (
    <aside className="right-rail" aria-label={t("about.title")}>
      {!viewer && (
        <section className="rail-card rail-join">
          <p className="rail-kicker">{t("about.welcome")}</p>
          <p>{t("about.welcomeBody")}</p>
          <Link href="/signup" className="btn btn-primary btn-block btn-sm">
            {t("nav.signup")}
          </Link>
          <Link href="/login" className="rail-join-login">
            {t("nav.login")}
          </Link>
        </section>
      )}

      <section className="rail-card">
        <h2>{t("about.title")}</h2>
        <p>{t("about.body")}</p>
        <div className="rail-stats">
          <span>
            <FiUsers aria-hidden="true" />
            <strong>{stats.members}</strong> {t("about.members")}
          </span>
          <span>
            <FiFileText aria-hidden="true" />
            <strong>{stats.posts}</strong> {t("about.posts")}
          </span>
          <span>
            <FiHeart aria-hidden="true" />
            <strong>{stats.comments}</strong> {t("about.comments")}
          </span>
        </div>
      </section>

      <section className="rail-card">
        <div className="rail-card-head">
          <h2>{t("tags.title")}</h2>
          <Link href="/tags">{t("nav.viewAll")}</Link>
        </div>
        <div className="rail-tags">
          {tags.map((tag) => (
            <TagChip key={tag.tag} tag={tag.tag} count={tag.count} />
          ))}
        </div>
      </section>

      {people.length > 0 && (
        <section className="rail-card">
          <h2>{t("about.whoToFollow")}</h2>
          <div className="rail-people">
            {people.map((person) => (
              <div key={person.id} className="rail-person">
                <Avatar
                  name={person.name}
                  username={person.username}
                  size={38}
                />
                <div className="rail-person-copy">
                  <Link href={`/u/${person.username}`}>{person.name}</Link>
                  <span className="muted">@{person.username}</span>
                </div>
                <FollowButton
                  username={person.username}
                  initialFollowed={false}
                  size="sm"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rail-card rail-guidelines">
        <h2>{t("about.guidelines")}</h2>
        <ul>
          <li>{t("about.guideline1")}</li>
          <li>{t("about.guideline2")}</li>
          <li>{t("about.guideline3")}</li>
        </ul>
        <Link href="/explore">{t("nav.learnMore")}</Link>
      </section>
    </aside>
  );
}
