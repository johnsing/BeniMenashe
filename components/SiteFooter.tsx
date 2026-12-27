import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function SiteFooter() {
  const nav = await getTranslations("Nav");
  const footer = await getTranslations("Footer");

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div>
          <strong>N-MENASHE</strong>
          <p className="muted">{footer("tagline")}</p>
        </div>
        <nav aria-label={nav("main")}>
          <Link href="/">{nav("home")}</Link>
          <Link href="/library">{nav("library")}</Link>
          <Link href="/library/parashat">{nav("parashat")}</Link>
          <Link href="/calendar">{nav("calendar")}</Link>
          <Link href="/videos">{nav("videos")}</Link>
          <Link href="/qa">{nav("qa")}</Link>
        </nav>
        <p className="site-footer-note muted">{footer("rights")}</p>
      </div>
    </footer>
  );
}
