import { getTranslations } from "next-intl/server";
import { FiEdit3, FiSearch } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import type { Viewer } from "@/lib/auth";
import LocaleSwitcher from "@/app/components/Header/LocaleSwitcher";
import SearchBox from "./SearchBox";
import UserMenu from "./UserMenu";

export default async function TopBar({
  viewer,
  locale,
}: {
  viewer: Viewer | null;
  locale: string;
}) {
  const t = await getTranslations("Social.nav");

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="brand" aria-label={t("home")}>
          <span className="brand-mark" aria-hidden="true">
            N
          </span>
          <span className="brand-word">N-MENASHE</span>
        </Link>

        <nav className="topbar-nav" aria-label={t("main")}>
          <Link href="/">{t("home")}</Link>
          <Link href="/explore">{t("explore")}</Link>
          <Link href="/tags">{t("tags")}</Link>
        </nav>

        <div className="topbar-search">
          <SearchBox compact />
        </div>

        <div className="topbar-actions">
          <Link href="/search" className="topbar-icon-link" aria-label={t("search")}>
            <FiSearch aria-hidden="true" />
          </Link>

          <div className="topbar-locale">
            <LocaleSwitcher />
          </div>

          {viewer ? (
            <>
              <Link href="/write" className="btn btn-primary btn-sm topbar-write">
                <FiEdit3 aria-hidden="true" />
                <span>{t("write")}</span>
              </Link>
              <UserMenu viewer={viewer} locale={locale} />
            </>
          ) : (
            <>
              <Link href="/login" className="topbar-login">
                {t("login")}
              </Link>
              <Link href="/signup" className="btn btn-primary btn-sm topbar-signup">
                {t("signup")}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
