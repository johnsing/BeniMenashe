import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function FeedTabs({
  active,
  basePath = "/",
  tag,
  showFollowing = true,
}: {
  active: "latest" | "top" | "following";
  basePath?: string;
  tag?: string;
  showFollowing?: boolean;
}) {
  const t = await getTranslations("Social.feed");
  const latestHref = tag ? `/tags/${tag}` : basePath;
  const topHref = tag ? `/tags/${tag}?sort=top` : `${basePath}?sort=top`;

  return (
    <nav className="feed-tabs" aria-label={t("sortLabel")}>
      <Link
        href={latestHref}
        className={active === "latest" ? "is-active" : undefined}
      >
        {t("latest")}
      </Link>
      <Link href={topHref} className={active === "top" ? "is-active" : undefined}>
        {t("top")}
      </Link>
      {showFollowing && !tag && (
        <Link
          href={`${basePath}?tab=following`}
          className={active === "following" ? "is-active" : undefined}
        >
          {t("following")}
        </Link>
      )}
    </nav>
  );
}
