import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import RefreshButton from "@/components/RefreshButton";

export default async function SiteHeader() {
  const t = await getTranslations("Nav");

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="brand" aria-label="N-MENASHE">
          <span className="brand-mark" aria-hidden="true">
            N
          </span>
          <span className="brand-word">N-MENASHE</span>
        </Link>

        <nav className="topbar-nav" aria-label={t("main")}>
          <Link href="/">{t("home")}</Link>
          <Link href="/library">{t("library")}</Link>
          <Link href="/library/parashat">{t("parashat")}</Link>
          <Link href="/calendar">{t("calendar")}</Link>
          <Link href="/zmanim">{t("zmanim")}</Link>
          <Link href="/videos">{t("videos")}</Link>
          <Link href="/qa">{t("qa")}</Link>
        </nav>

        <div className="topbar-spacer" aria-hidden="true" />

        <div className="topbar-actions">
          <RefreshButton />
          <div className="topbar-locale">
            <LocaleSwitcher />
          </div>
        </div>
      </div>
    </header>
  );
}
