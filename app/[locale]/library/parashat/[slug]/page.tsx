// app/[locale]/library/parashat/[slug]/page.tsx — bilingual weekly portion reader
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FiArrowLeft, FiArrowRight, FiExternalLink } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import { getBook } from "@/content/books";
import {
  PARASHIYOT,
  getParasha,
  parashaIndex,
} from "@/content/parashat";
import { getSefariaText, parseStart } from "@/lib/sefaria";
import ReaderShell from "@/components/Library/ReaderShell";
import ReaderText from "@/components/Library/ReaderText";
import SefariaNote from "@/components/Library/SefariaNote";

export const revalidate = 86400;

// All 54 portions are described at build time.
export function generateStaticParams() {
  return PARASHIYOT.map((portion) => ({ slug: portion.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const portion = getParasha(slug);
  return {
    title: portion ? `${portion.name} (${portion.hebrew})` : "Parashat",
    description: portion
      ? `${portion.name}, ${portion.range} — Hebrew and English from Sefaria.`
      : undefined,
  };
}

export default async function ParashatReaderPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug } = await params;
  const portion = getParasha(slug);
  if (!portion) notFound();

  const start = parseStart(portion.ref);
  const text = await getSefariaText(portion.ref, start.chapter, start.verse);
  const verseCount =
    text?.chapters.reduce((sum, item) => sum + item.verses.length, 0) ?? 0;

  const index = parashaIndex(slug);
  const previous = index > 0 ? PARASHIYOT[index - 1] : null;
  const next =
    index >= 0 && index < PARASHIYOT.length - 1 ? PARASHIYOT[index + 1] : null;

  const book = getBook(portion.book);
  const sefariaHref = `https://www.sefaria.org/${encodeURIComponent(
    portion.ref,
  )}`;

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/library">Library</Link>
        <span aria-hidden="true">/</span>
        <Link href="/library/parashat">Parashat</Link>
        <span aria-hidden="true">/</span>
        <span>{portion.name}</span>
      </nav>

      <header className="lib-reader-head">
        <div className="lib-reader-head-copy">
          <p className="lib-kicker">
            Parashat HaShavua{book ? ` · ${book.name}` : ""}
          </p>
          <h1>
            <span className="lib-reader-he" lang="he" dir="rtl">
              {portion.hebrew}
            </span>{" "}
            {portion.name}
          </h1>
          <p className="muted">
            {portion.range}
            {verseCount > 0 ? ` · ${verseCount} verses` : ""}
          </p>
        </div>
      </header>

      {!text || verseCount === 0 ? (
        <div className="empty-state">
          <p>Couldn’t load this portion right now.</p>
          <a
            href={sefariaHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn"
          >
            Open on Sefaria
            <FiExternalLink aria-hidden="true" />
          </a>
        </div>
      ) : (
        <ReaderShell
          attribution={<SefariaNote text={text} href={sefariaHref} />}
        >
          <ReaderText
            chapters={text.chapters}
            bookName={book?.name ?? "Torah"}
          />
        </ReaderShell>
      )}

      <nav className="lib-reader-nav" aria-label="Parasha navigation">
        {previous ? (
          <Link
            className="btn"
            href={`/library/parashat/${previous.slug}`}
          >
            <FiArrowLeft aria-hidden="true" className="dir-icon" />
            {previous.name}
          </Link>
        ) : (
          <Link className="btn" href="/library/parashat">
            <FiArrowLeft aria-hidden="true" className="dir-icon" />
            All portions
          </Link>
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
