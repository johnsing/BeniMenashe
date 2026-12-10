// app/[locale]/library/[book]/[chapter]/page.tsx — bilingual Sefaria reader
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FiArrowLeft, FiArrowRight, FiExternalLink } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import { getBook } from "@/content/books";
import { getSefariaText } from "@/lib/sefaria";
import ChapterSelect from "@/components/Library/ChapterSelect";
import ReaderShell from "@/components/Library/ReaderShell";
import ReaderText from "@/components/Library/ReaderText";
import SefariaNote from "@/components/Library/SefariaNote";

export const revalidate = 86400;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; book: string; chapter: string }>;
}): Promise<Metadata> {
  const { book: slug, chapter } = await params;
  const book = getBook(slug);
  return {
    title: book ? `${book.name} ${chapter}` : "Library",
    description: book
      ? `Read ${book.name} chapter ${chapter} in Hebrew with English translation.`
      : undefined,
  };
}

export default async function ChapterPage({
  params,
}: {
  params: Promise<{ locale: string; book: string; chapter: string }>;
}) {
  const { book: slug, chapter } = await params;
  const book = getBook(slug);
  const number = Number(chapter);

  if (!book || !Number.isInteger(number) || number < 1 || number > book.chapters) {
    notFound();
  }

  const text = await getSefariaText(`${book.sefaria}.${number}`);
  const verseCount =
    text?.chapters.reduce((sum, item) => sum + item.verses.length, 0) ?? 0;

  const previous = number > 1 ? number - 1 : null;
  const next = number < book.chapters ? number + 1 : null;
  const sefariaHref = `https://www.sefaria.org/${encodeURIComponent(
    `${book.sefaria}.${number}`,
  )}`;

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/library">Library</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/library/${book.slug}`}>{book.name}</Link>
        <span aria-hidden="true">/</span>
        <span>Chapter {number}</span>
      </nav>

      <header className="lib-reader-head">
        <div className="lib-reader-head-copy">
          <p className="lib-kicker">{book.section}</p>
          <h1>
            <span className="lib-reader-he" lang="he" dir="rtl">
              {book.hebrew}
            </span>{" "}
            {book.name} {number}
          </h1>
          <p className="muted">
            Hebrew with English translation
            {verseCount > 0 ? ` · ${verseCount} verses` : ""}
          </p>
        </div>
        <ChapterSelect
          book={book.slug}
          chapters={book.chapters}
          current={number}
        />
      </header>

      {!text || verseCount === 0 ? (
        <div className="empty-state">
          <p>Couldn’t load this chapter right now.</p>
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
          <ReaderText chapters={text.chapters} bookName={book.name} />
        </ReaderShell>
      )}

      <nav className="lib-reader-nav" aria-label="Chapter navigation">
        {previous ? (
          <Link
            className="btn"
            href={`/library/${book.slug}/${previous}`}
          >
            <FiArrowLeft aria-hidden="true" className="dir-icon" />
            Chapter {previous}
          </Link>
        ) : (
          <Link className="btn" href={`/library/${book.slug}`}>
            <FiArrowLeft aria-hidden="true" className="dir-icon" />
            All chapters
          </Link>
        )}
        {next ? (
          <Link className="btn" href={`/library/${book.slug}/${next}`}>
            Chapter {next}
            <FiArrowRight aria-hidden="true" className="dir-icon" />
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}
