// app/[locale]/book/page.tsx — personal book library with built-in EPUB reader
import type { Metadata } from "next";
import BookLibrary from "@/components/Book/BookLibrary";

export const metadata: Metadata = {
  title: "Book Library",
  description:
    "Keep EPUBs, PDFs and books together in a private browser library and read EPUBs in the built-in reader.",
};

export default function BookPage() {
  return (
    <div className="page-shell">
      <main>
        <BookLibrary />
      </main>
    </div>
  );
}
