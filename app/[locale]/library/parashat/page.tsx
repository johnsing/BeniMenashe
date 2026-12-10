// app/[locale]/library/parashat/page.tsx — index of the 54 weekly portions
import type { Metadata } from "next";
import { FiArrowRight } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import { getBook } from "@/content/books";
import { PARASHIYOT } from "@/content/parashat";

export const metadata: Metadata = {
  title: "Parashat HaShavua",
  description:
    "The 54 weekly Torah portions, read in Hebrew with English translation from Sefaria.",
};

const BOOK_ORDER = [
  "genesis",
  "exodus",
  "leviticus",
  "numbers",
  "deuteronomy",
] as const;

export default function ParashatIndexPage() {
  const groups = BOOK_ORDER.flatMap((slug) => {
    const book = getBook(slug);
    if (!book) return [];
    return [
      {
        book,
        portions: PARASHIYOT.filter((portion) => portion.book === slug),
      },
    ];
  });

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/library">Library</Link>
        <span aria-hidden="true">/</span>
        <span>Parashat HaShavua</span>
      </nav>

      <section className="lib-hero lib-hero-compact">
        <div className="lib-hero-copy">
          <p className="lib-kicker">פָּרָשַׁת הַשָּׁבוּעַ · Sefaria</p>
          <h1>Parashat HaShavua</h1>
          <p>
            All 54 weekly portions across the five books of the Torah, in Hebrew
            with the English translation.
          </p>
        </div>
        <span className="lib-hero-mark" aria-hidden="true">
          פרשת
        </span>
      </section>

      {groups.map(({ book, portions }) => (
        <section key={book.slug} className="lib-parasha-group">
          <div className="lib-section-head">
            <h2>
              {book.name}{" "}
              <span className="lib-section-he" lang="he" dir="rtl">
                {book.hebrew}
              </span>
            </h2>
            <span className="lib-count">
              <bdi>
                {portions.length}{" "}
                {portions.length === 1 ? "portion" : "portions"}
              </bdi>
            </span>
          </div>
          <div className="lib-parasha-grid">
            {portions.map((portion) => (
              <Link
                key={portion.slug}
                href={`/library/parashat/${portion.slug}`}
                className="lib-parasha-card"
              >
                <span className="lib-parasha-he" lang="he" dir="rtl">
                  {portion.hebrew}
                </span>
                <span className="lib-parasha-copy">
                  <strong>{portion.name}</strong>
                  <span className="muted">{portion.range}</span>
                </span>
                <FiArrowRight
                  aria-hidden="true"
                  className="dir-icon lib-parasha-arrow"
                />
              </Link>
            ))}
          </div>
        </section>
      ))}

      <Link href="/library" className="btn btn-ghost">
        Back to the library
      </Link>
    </>
  );
}
