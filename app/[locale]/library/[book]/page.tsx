// app/[locale]/library/[book]/page.tsx — chapters of one Tanakh book
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FiArrowLeft, FiArrowRight, FiBookOpen } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import { BOOKS, getBook } from "@/content/books";

// All 39 book pages are described at build time.
export function generateStaticParams() {
  return BOOKS.map((book) => ({ book: book.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; book: string }>;
}): Promise<Metadata> {
  const { book: slug } = await params;
  const book = getBook(slug);
  return {
    title: book ? `${book.name} (${book.hebrew})` : "Library",
    description: book
      ? `Read ${book.name} in Hebrew with English translation from Sefaria.`
      : undefined,
  };
}

export default async function BookPage({
  params,
}: {
  params: Promise<{ locale: string; book: string }>;
}) {
  const { book: slug } = await params;
  const book = getBook(slug);
  if (!book) notFound();

  const index = BOOKS.findIndex((item) => item.slug === book.slug);
  const previous = index > 0 ? BOOKS[index - 1] : null;
  const next = index < BOOKS.length - 1 ? BOOKS[index + 1] : null;

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/library">Library</Link>
        <span aria-hidden="true">/</span>
        <span>{book.name}</span>
      </nav>

      <header className="lib-book-hero">
        <span className="lib-book-mark" lang="he" dir="rtl" aria-hidden="true">
          {book.hebrew}
        </span>
        <div className="lib-book-copy">
          <p className="lib-kicker">{book.section}</p>
          <h1>{book.name}</h1>
          <p className="muted">
            {book.chapters} {book.chapters === 1 ? "chapter" : "chapters"} ·
            Hebrew + English
          </p>
        </div>
        <Link
          href={`/library/${book.slug}/1`}
          className="btn btn-primary lib-book-start"
        >
          <FiBookOpen aria-hidden="true" />
          Start reading
        </Link>
      </header>

      <section aria-labelledby="chapters-heading">
        <div className="lib-section-head">
          <h2 id="chapters-heading">Chapters</h2>
          <Link href="/library" className="lib-section-link">
            All books
          </Link>
        </div>
        <div className="lib-chapters">
          {Array.from({ length: book.chapters }, (_, i) => i + 1).map(
            (chapter) => (
              <Link
                key={chapter}
                href={`/library/${book.slug}/${chapter}`}
                className="lib-chapter"
                aria-label={`${book.name} chapter ${chapter}`}
              >
                {chapter}
              </Link>
            ),
          )}
        </div>
      </section>

      <nav className="lib-booknav" aria-label="Browse books">
        {previous ? (
          <Link href={`/library/${previous.slug}`} className="btn btn-ghost">
            <FiArrowLeft aria-hidden="true" className="dir-icon" />
            {previous.name}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/library/${next.slug}`} className="btn btn-ghost">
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
