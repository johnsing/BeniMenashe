import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function FeedTabs({
  basePath = "/",
}: {
  basePath?: string;
}) {
  const t = await getTranslations("Social.feed");

  return (
    <nav className="feed-tabs" aria-label={t("sortLabel")}>
      <Link href={basePath} className="is-active">
        {t("latest")}
      </Link>
    </nav>
  );
}
