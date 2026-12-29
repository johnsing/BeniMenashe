// app/[locale]/library/page.tsx — Tanakh library landing page
import type { Metadata } from "next";
import { FiBookOpen, FiCalendar, FiUpload } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import { BOOKS } from "@/content/books";
import LibraryBrowser from "@/components/Library/LibraryBrowser";

export const metadata: Metadata = {
  title: "Tanakh Library",
  description:
    "Read the Torah, Prophets, and Writings in Hebrew with the English translation from Sefaria.",
};

export default function LibraryPage() {
  return (
    <>
      <section className="lib-hero">
        <div className="lib-hero-copy">
          <p className="lib-kicker">תַּנַ״ךְ · Sefaria</p>
          <h1>Tanakh Library</h1>
          <p>
            Read the Torah, Prophets, and Writings in Hebrew alongside the
            English translation — every chapter, one click away.
          </p>
          <div className="lib-hero-actions">
            <Link href="/library/genesis/1" className="btn btn-primary">
              <FiBookOpen aria-hidden="true" />
              Start with Genesis
            </Link>
            <Link href="/library/parashat" className="btn btn-ghost">
              <FiCalendar aria-hidden="true" />
              Parashat HaShavua
            </Link>
            <Link href="/book" className="btn btn-ghost">
              <FiUpload aria-hidden="true" />
              Upload to Library
            </Link>
          </div>
        </div>
        <span className="lib-hero-mark" aria-hidden="true">
          תנ״ך
        </span>
      </section>

      <LibraryBrowser books={BOOKS} />
    </>
  );
}
