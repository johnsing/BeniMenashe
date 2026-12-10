"use client";

import { useMemo, useState } from "react";
import { FiSearch } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import type { Book } from "@/content/books";

const FILTERS = ["All", "Torah", "Nevi'im", "Ketuvim"] as const;
type Filter = (typeof FILTERS)[number];

export default function LibraryBrowser({ books }: { books: Book[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return books.filter((book) => {
      if (filter !== "All" && book.section !== filter) return false;
      if (!needle) return true;
      return (
        book.name.toLowerCase().includes(needle) ||
        book.hebrew.includes(query.trim()) ||
        book.slug.includes(needle)
      );
    });
  }, [books, filter, query]);

  const chapterCount = results.reduce((sum, book) => sum + book.chapters, 0);

  return (
    <section className="lib-browser" aria-labelledby="library-books">
      <div className="lib-browser-head">
        <div>
          <h2 id="library-books">Browse books</h2>
          <p className="lib-count">
            <bdi>
              {results.length} {results.length === 1 ? "book" : "books"} ·{" "}
              {chapterCount} chapters
            </bdi>
          </p>
        </div>

        <label className="lib-search">
          <FiSearch aria-hidden="true" />
          <span className="sr-only">Search the Tanakh</span>
          <input
            type="search"
            dir="auto"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search books…"
          />
        </label>
      </div>

      <div className="lib-tabs" role="group" aria-label="Filter by section">
        {FILTERS.map((section) => (
          <button
            key={section}
            type="button"
            className={`lib-tab${filter === section ? " is-active" : ""}`}
            onClick={() => setFilter(section)}
            aria-pressed={filter === section}
          >
            {section}
          </button>
        ))}
      </div>

      {results.length === 0 ? (
        <div className="empty-state">
          <p>No books match “{query.trim()}”.</p>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setQuery("");
              setFilter("All");
            }}
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="lib-grid">
          {results.map((book) => (
            <Link
              key={book.slug}
              href={`/library/${book.slug}`}
              className="lib-book"
            >
              <span className="lib-book-he" lang="he">
                {book.hebrew}
              </span>
              <span className="lib-book-name">{book.name}</span>
              <span className="lib-book-meta">
                {book.section} · {book.chapters}{" "}
                {book.chapters === 1 ? "chapter" : "chapters"}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
