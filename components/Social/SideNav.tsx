"use client";

import {
  FiBook,
  FiBookmark,
  FiCalendar,
  FiCompass,
  FiEdit3,
  FiHome,
  FiMessageSquare,
  FiTag,
  FiVideo,
  FiClock,
} from "react-icons/fi";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import type { TagCount } from "@/lib/community";

export default function SideNav({
  tags,
  isAuth,
}: {
  tags: TagCount[];
  isAuth: boolean;
}) {
  const t = useTranslations("Social.nav");
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  // The library section contains Parashat, so only highlight one at a time.
  const libraryActive =
    pathname === "/library" ||
    (pathname.startsWith("/library/") &&
      !pathname.startsWith("/library/parashat"));

  return (
    <aside className="side-nav" aria-label={t("main")}>
      <nav className="side-group">
        <Link href="/" className={`side-link${isActive("/") ? " is-active" : ""}`}>
          <FiHome aria-hidden="true" /> {t("home")}
        </Link>
        <Link
          href="/explore"
          className={`side-link${isActive("/explore") ? " is-active" : ""}`}
        >
          <FiCompass aria-hidden="true" /> {t("explore")}
        </Link>
        <Link href="/tags" className={`side-link${isActive("/tags") ? " is-active" : ""}`}>
          <FiTag aria-hidden="true" /> {t("tags")}
        </Link>
        <Link
          href="/bookmarks"
          className={`side-link${isActive("/bookmarks") ? " is-active" : ""}`}
        >
          <FiBookmark aria-hidden="true" /> {t("bookmarks")}
        </Link>
        <Link href="/write" className={`side-link${isActive("/write") ? " is-active" : ""}`}>
          <FiEdit3 aria-hidden="true" /> {t("write")}
        </Link>
      </nav>

      <nav className="side-group" aria-label={t("learn")}>
        <p className="side-heading">{t("learn")}</p>
        <Link
          href="/library"
          className={`side-link${libraryActive ? " is-active" : ""}`}
        >
          <FiBook aria-hidden="true" /> {t("library")}
        </Link>
        <Link
          href="/videos"
          className={`side-link${isActive("/videos") ? " is-active" : ""}`}
        >
          <FiVideo aria-hidden="true" /> {t("videos")}
        </Link>
        <Link href="/qa" className={`side-link${isActive("/qa") ? " is-active" : ""}`}>
          <FiMessageSquare aria-hidden="true" /> {t("qa")}
        </Link>
        <Link
          href="/calendar"
          className={`side-link${isActive("/calendar") ? " is-active" : ""}`}
        >
          <FiClock aria-hidden="true" /> {t("calendar")}
        </Link>
        <Link
          href="/library/parashat"
          className={`side-link${isActive("/library/parashat") ? " is-active" : ""}`}
        >
          <FiCalendar aria-hidden="true" /> {t("parashat")}
        </Link>
      </nav>

      {tags.length > 0 && (
        <div className="side-group">
          <p className="side-heading">{t("popularTags")}</p>
          <div className="side-tags">
            {tags.slice(0, 7).map((tag) => (
              <Link key={tag.tag} href={`/tags/${tag.tag}`} className="side-tag">
                #{tag.tag}
                <span>{tag.count}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {!isAuth && (
        <div className="side-join">
          <p>{t("joinBody")}</p>
          <Link href="/signup" className="btn btn-primary btn-block btn-sm">
            {t("join")}
          </Link>
        </div>
      )}
    </aside>
  );
}
