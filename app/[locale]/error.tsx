"use client";
// app/[locale]/error.tsx — route-level error boundary (must be a Client Component)
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("Common");

  useEffect(() => {
    // Log to console (swap for your analytics later)
    console.error(error);
  }, [error]);

  return (
    <main className="container">
      <header className="hero">
        <h1>{t("errorTitle")}</h1>
        <p className="muted">{error.message || t("errorBody")}</p>
        <div
          style={{
            marginTop: "1.25rem",
            display: "flex",
            gap: "0.75rem",
            justifyContent: "center",
          }}
        >
          <button className="btn" onClick={reset}>
            {t("tryAgain")}
          </button>
          <Link href="/" className="btn">
            {t("backHome")}
          </Link>
        </div>
      </header>
    </main>
  );
}
