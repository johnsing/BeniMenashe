import { getTranslations } from "next-intl/server";

export default async function Loading() {
  const t = await getTranslations("Common");

  return (
    <main className="container">
      <header className="hero">
        <p className="muted">{t("loading")}</p>
      </header>
    </main>
  );
}
