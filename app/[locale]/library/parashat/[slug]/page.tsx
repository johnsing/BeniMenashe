// app/[locale]/library/parashat/[slug]/page.tsx — bilingual weekly portion reader
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import { getBook } from "@/content/books";
import {
  PARASHIYOT,
  getParasha,
  parashaIndex,
} from "@/content/parashat";
import ParashaReader from "@/components/Library/ParashaReader";

// Text is fetched on demand (and cached per Sefaria ref) rather than prerendering
// all 54 portions at build time, which can trigger Sefaria rate limiting.
export const revalidate = 86400;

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

  const index = parashaIndex(slug);
  const previous = index > 0 ? PARASHIYOT[index - 1] : null;
  const next =
    index >= 0 && index < PARASHIYOT.length - 1 ? PARASHIYOT[index + 1] : null;

  const book = getBook(portion.book);

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/library">Library</Link>
        <span aria-hidden="true">/</span>
        <Link href="/library/parashat">Parashat</Link>
        <span aria-hidden="true">/</span>
        <span>{portion.name}</span>
      </nav>

      <ParashaReader
        name={portion.name}
        hebrew={portion.hebrew}
        sourceRef={portion.ref}
        range={portion.range}
        kicker={`Parashat HaShavua${book ? ` · ${book.name}` : ""}`}
        bookName={book?.name ?? "Torah"}
      />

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
            This week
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
