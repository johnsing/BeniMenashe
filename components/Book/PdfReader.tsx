"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiDownload,
  FiExternalLink,
  FiFileText,
  FiX,
} from "react-icons/fi";
import { dataUrlToBlob, formatBytes, type BookFile } from "@/lib/bookLibrary";

export default function PdfReader({
  file,
  onClose,
}: {
  file: BookFile;
  onClose: () => void;
}) {
  // This component only mounts in the browser after the user picks a saved PDF,
  // so creating the blob URL in a lazy initializer is safe and avoids effect state.
  const [objectUrl] = useState<string | null>(() => {
    try {
      const blob = dataUrlToBlob(file.dataUrl, "application/pdf");
      if (!blob) return null;
      const pdfBlob =
        blob.type === "application/pdf"
          ? blob
          : new Blob([blob], { type: "application/pdf" });
      return URL.createObjectURL(pdfBlob);
    } catch {
      return null;
    }
  });

  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;

  const title = file.title || file.name;

  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/65 p-2 sm:p-6"
      data-lenis-prevent
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-pdf-reader-title"
        className="flex h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3 sm:items-center sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex shrink-0 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1.5 text-xs font-bold text-[var(--accent-strong)]">
              PDF
            </span>
            <div className="min-w-0">
              <h2
                id="book-pdf-reader-title"
                className="truncate text-sm font-semibold sm:text-base"
              >
                {title}
              </h2>
              <p className="truncate text-xs text-[var(--muted)]">
                {file.name} · {formatBytes(file.size)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {objectUrl && (
              <>
                <a
                  href={objectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] transition hover:border-[var(--accent-strong)] hover:bg-[var(--accent-soft)]"
                >
                  <FiExternalLink aria-hidden="true" />
                  <span className="hidden sm:inline">Open in new tab</span>
                  <span className="sm:hidden">Open</span>
                </a>
                <a
                  href={objectUrl}
                  download={file.name}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] transition hover:border-[var(--accent-strong)] hover:bg-[var(--accent-soft)]"
                >
                  <FiDownload aria-hidden="true" />
                  Download
                </a>
              </>
            )}
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[#141414] transition hover:bg-[var(--accent-strong)]"
              aria-label="Close PDF reader"
            >
              <FiX aria-hidden="true" />
              Close
            </button>
          </div>
        </header>

        <div className="relative min-h-0 flex-1 bg-slate-200 dark:bg-slate-900">
          {objectUrl ? (
            <iframe
              key={objectUrl}
              src={objectUrl}
              title={`PDF reader: ${title}`}
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <FiFileText
                className="h-10 w-10 text-[var(--muted)]"
                aria-hidden="true"
              />
              <div>
                <p className="text-center! font-semibold">
                  This PDF could not be opened in the reader.
                </p>
                <p className="mt-1 text-center! text-sm text-[var(--muted)]">
                  The saved file may be incomplete. Try downloading it instead.
                </p>
              </div>
              <a
                href={file.dataUrl}
                download={file.name}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-sm font-bold text-[#141414] transition hover:bg-[var(--accent-strong)]"
              >
                <FiDownload aria-hidden="true" />
                Download file
              </a>
            </div>
          )}
        </div>
      </section>
    </div>,
    document.body,
  );
}
