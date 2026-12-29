import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import {
  FiArrowRight,
  FiBookOpen,
  FiCalendar,
  FiClock,
  FiFilm,
  FiMessageSquare,
} from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import { BOOKS } from "@/content/books";
import { PARASHIYOT } from "@/content/parashat";
import { getWeeklyParasha } from "@/lib/sefaria";
import BOOK from "@/app/[locale]/book/page";

export const revalidate = 3600;

const TANAKH_SECTIONS = [
  { key: "torah", count: BOOKS.filter((book) => book.section === "Torah").length },
  {
    key: "neviim",
    count: BOOKS.filter((book) => book.section === "Nevi'im").length,
  },
  {
    key: "ketuvim",
    count: BOOKS.filter((book) => book.section === "Ketuvim").length,
  },
] as const;

const TOTAL_CHAPTERS = BOOKS.reduce((sum, book) => sum + book.chapters, 0);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Home" });

  return {
    title: { absolute: t("metaTitle") },
    description: t("metaDescription"),
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [t, weekly] = await Promise.all([
    getTranslations({ locale, namespace: "Home" }),
    getWeeklyParasha(),
  ]);

  const portion = weekly
    ? PARASHIYOT.find((item) => item.ref === weekly.ref)
    : null;
  const parashaHref = portion
    ? `/library/parashat/${portion.slug}`
    : "/library/parashat";

  const features = [
    {
      key: "parashat",
      href: "/library/parashat",
      Icon: FiCalendar,
      meta: t("cards.parashat.meta", { count: PARASHIYOT.length }),
    },
    {
      key: "calendar",
      href: "/calendar",
      Icon: FiClock,
      meta: t("cards.calendar.meta"),
    },
    {
      key: "videos",
      href: "/videos",
      Icon: FiFilm,
      meta: t("cards.videos.meta"),
    },
  ] as const;

  return (
    <div className="page-shell">
      <main className="home-page">
        <section className="home-hero">
          <div className="home-hero-copy">
            <p className="home-kicker">{t("kicker")}</p>
            <h1 className="home-title">
              {t("titleLead")}{" "}
              <span className="home-title-accent">{t("titleAccent")}</span>
            </h1>
            <p className="home-lead">{t("lead")}</p>

            <div className="home-actions">
              <Link href="/library" className="btn btn-primary home-btn-lg">
                <FiBookOpen aria-hidden="true" />
                {t("primaryCta")}
              </Link>
              <Link href="/library/parashat" className="btn home-btn-lg">
                <FiCalendar aria-hidden="true" />
                {t("secondaryCta")}
              </Link>
            </div>

            <dl className="home-stats">
              <div>
                <dt>{t("stats.books")}</dt>
                <dd>{BOOKS.length}</dd>
              </div>
              <div>
                <dt>{t("stats.chapters")}</dt>
                <dd>{TOTAL_CHAPTERS}</dd>
              </div>
              <div>
                <dt>{t("stats.parashiyot")}</dt>
                <dd>{PARASHIYOT.length}</dd>
              </div>
            </dl>
          </div>

          <aside className="home-parasha" aria-labelledby="home-parasha-title">
            <div className="home-parasha-head">
              <p className="home-parasha-kicker">{t("parasha.kicker")}</p>
              <span className="home-parasha-badge">{t("parasha.badge")}</span>
            </div>

            {weekly ? (
              <>
                <p className="home-parasha-he" lang="he" dir="rtl">
                  {weekly.hebrew || weekly.name}
                </p>
                <h2 id="home-parasha-title" className="home-parasha-name">
                  {weekly.name}
                </h2>
                <p className="home-parasha-range">{weekly.range}</p>
              </>
            ) : (
              <p id="home-parasha-title" className="home-parasha-fallback">
                {t("parasha.fallback")}
              </p>
            )}

            <Link href={parashaHref} className="home-parasha-link">
              {weekly ? t("parasha.cta") : t("secondaryCta")}
              <FiArrowRight aria-hidden="true" className="dir-icon" />
            </Link>
          </aside>
        </section>

        <section className="home-section" aria-labelledby="home-explore">
          <div className="home-section-head">
            <div>
              <p className="home-section-kicker">{t("explore.kicker")}</p>
              <h2 id="home-explore">{t("explore.title")}</h2>
            </div>
            <p className="home-section-sub">{t("explore.subtitle")}</p>
          </div>

          <div className="home-grid">
            <Link href="/library" className="home-card home-card-library">
              <span className="home-card-icon" aria-hidden="true">
                <FiBookOpen />
              </span>
              <h3 className="home-card-title">{t("cards.library.title")}</h3>
              <p className="home-card-text">{t("cards.library.text")}</p>

              <span className="home-sections">
                {TANAKH_SECTIONS.map((section) => (
                  <span key={section.key} className="home-section-chip">
                    {t(`sections.${section.key}`)}
                    <span>
                      {section.count} {t("sections.booksUnit")}
                    </span>
                  </span>
                ))}
              </span>

              <span className="home-card-meta">
                {t("cards.library.meta", {
                  books: BOOKS.length,
                  chapters: TOTAL_CHAPTERS,
                })}
              </span>
              <span className="home-card-foot">
                {t("cards.library.cta")}
                <FiArrowRight aria-hidden="true" className="dir-icon" />
              </span>
            </Link>

            {features.map(({ key, href, Icon, meta }) => (
              <Link key={key} href={href} className="home-card">
                <span className="home-card-icon" aria-hidden="true">
                  <Icon />
                </span>
                <h3 className="home-card-title">{t(`cards.${key}.title`)}</h3>
                <p className="home-card-text">{t(`cards.${key}.text`)}</p>
                <span className="home-card-meta">{meta}</span>
                <span className="home-card-foot">
                  {t(`cards.${key}.cta`)}
                  <FiArrowRight aria-hidden="true" className="dir-icon" />
                </span>
              </Link>
            ))}

            <Link href="/qa" className="home-card home-card-qa">
              <span className="home-card-icon" aria-hidden="true">
                <FiMessageSquare />
              </span>
              <div className="home-card-qa-copy">
                <h3 className="home-card-title">{t("cards.qa.title")}</h3>
                <p className="home-card-text">{t("cards.qa.text")}</p>
              </div>
              <div className="home-card-qa-side">
                <span className="home-card-meta">{t("cards.qa.meta")}</span>
                <span className="home-card-foot">
                  {t("cards.qa.cta")}
                  <FiArrowRight aria-hidden="true" className="dir-icon" />
                </span>
              </div>
            </Link>
          </div>
        </section>

        <figure className="home-quote">
          <blockquote>
            <p className="home-quote-he" lang="he" dir="rtl">
              {t("quote.he")}
            </p>
            {locale !== "he" && (
              <p className="home-quote-text">{t("quote.text")}</p>
            )}
          </blockquote>
          <figcaption>{t("quote.ref")}</figcaption>

          <BOOK/>
        </figure>
      </main>
    </div>
  );
}
