import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function SiteFooter() {
  const t = await getTranslations("Social.footer");
  const nav = await getTranslations("Social.nav");

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div>
          <strong>N-MENASHE</strong>
          <p className="muted">{t("tagline")}</p>
        </div>
        <nav aria-label={nav("main")}>
          <Link href="/">{nav("home")}</Link>
          <Link href="/explore">{nav("explore")}</Link>
          <Link href="/tags">{nav("tags")}</Link>
          <Link href="/library">{nav("library")}</Link>
        </nav>
        <p className="site-footer-note muted">{t("rights")}</p>
      </div>
    </footer>
  );
}
