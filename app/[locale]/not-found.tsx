// app/[locale]/not-found.tsx — custom 404
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("Common");

  return (
    <main className="container">
      <header className="hero">
        <h1>{t("notFoundTitle")}</h1>
        <p className="muted">{t("notFoundBody")}</p>
        <Link
          href="/"
          className="btn"
          style={{ marginTop: "1.25rem", display: "inline-flex" }}
        >
          {t("backHome")}
        </Link>
      </header>
    </main>
  );
}
