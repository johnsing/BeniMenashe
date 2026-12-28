// app/[locale]/library/parashat/page.tsx — this week's Torah portion
import type { Metadata } from "next";
import { FiArrowLeft, FiArrowRight, FiExternalLink } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import { getBook } from "@/content/books";
import { PARASHIYOT, parashaIndex } from "@/content/parashat";
import { getWeeklyParasha } from "@/lib/sefaria";
import ParashaReader from "@/components/Library/ParashaReader";

// Render on request so a temporary Sefaria failure is never cached as a
// prerendered error page. The underlying fetches still cache successful data.
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const weekly = await getWeeklyParasha();
  return {
    title: weekly ? `${weekly.name} — Parashat HaShavua` : "Parashat HaShavua",
    description: weekly
      ? `This week's Torah portion, ${weekly.name} (${weekly.range}), in Hebrew with English translation from Sefaria.`
      : "This week's Torah portion in Hebrew with English translation from Sefaria.",
  };
}

export default async function ParashatPage() {
  const weekly = await getWeeklyParasha();

  if (!weekly) {
    return (
      <>
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/library">Library</Link>
          <span aria-hidden="true">/</span>
          <span>Weekly Parasha</span>
        </nav>

        <section className="lib-hero lib-hero-compact">
          <div className="lib-hero-copy">
            <p className="lib-kicker">פָּרָשַׁת הַשָּׁבוּעַ · Sefaria</p>
            <h1>Parashat HaShavua</h1>
            <p>
              Couldn’t load this week’s portion right now. You can read it on
              Sefaria.
            </p>
            <div className="lib-hero-actions">
              <a
                href="https://www.sefaria.org/calendar"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                Open Sefaria calendar
                <FiExternalLink aria-hidden="true" />
              </a>
            </div>
          </div>
          <span className="lib-hero-mark" aria-hidden="true">
            פרשת
          </span>
        </section>
      </>
    );
  }

  // Match against the local portion list so prev/next and book names stay
  // consistent. Combined portions have no single match; the reader still works.
  const portion = PARASHIYOT.find((item) => item.ref === weekly.ref);
  const book = portion ? getBook(portion.book) : null;
  const bookName =
    book?.name ??
    (weekly.range.replace(/\s*\d.*$/, "").trim() || "Torah");

  const index = portion ? parashaIndex(portion.slug) : -1;
  const previous = index > 0 ? PARASHIYOT[index - 1] : null;
  const next =
    index >= 0 && index < PARASHIYOT.length - 1 ? PARASHIYOT[index + 1] : null;

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/library">Library</Link>
        <span aria-hidden="true">/</span>
        <span>Weekly Parasha</span>
      </nav>

      <ParashaReader
        name={weekly.name}
        hebrew={weekly.hebrew}
        sourceRef={weekly.ref}
        range={weekly.range}
        kicker={`This week’s portion · ${bookName}`}
        bookName={bookName}
      />

      <nav className="lib-reader-nav" aria-label="Parasha navigation">
        {previous ? (
          <Link className="btn" href={`/library/parashat/${previous.slug}`}>
            <FiArrowLeft aria-hidden="true" className="dir-icon" />
            {previous.name}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link className="btn" href={`/library/parashat/${next.slug}`}>
            {next.name}
            <FiArrowRight aria-hidden="true" className="dir-icon" />
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}
