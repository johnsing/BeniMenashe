"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiDownload,
  FiExternalLink,
  FiFileText,
  FiMaximize2,
  FiMinimize2,
  FiX,
} from "react-icons/fi";
import { dataUrlToBlob, formatBytes, type BookFile } from "@/lib/bookLibrary";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "iframe",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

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

  const [loaded, setLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === dialogRef.current);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (document.fullscreenElement === dialog) {
      void document.exitFullscreen().catch(() => {});
      return;
    }

    if (!dialog.requestFullscreen) return;
    void dialog.requestFullscreen().catch(() => {});
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // Let the browser leave fullscreen first, then close on the next Esc.
        if (document.fullscreenElement === dialogRef.current) return;
        onClose();
        return;
      }

      if (event.key === "f" || event.key === "F") {
        const target = event.target as HTMLElement | null;
        if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) {
          return;
        }
        event.preventDefault();
        toggleFullscreen();
        return;
      }

      if (event.key !== "Tab") return;

      const root = dialogRef.current;
      if (!root) return;

      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(
        (element) =>
          element.offsetParent !== null || element === document.activeElement,
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [onClose, toggleFullscreen]);

  if (typeof document === "undefined") return null;

  const title = file.title || file.name;

  return createPortal(
    <div
      className="book-reader-overlay"
      data-lenis-prevent
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-pdf-reader-title"
        lang="en"
        dir="ltr"
        className="book-reader-dialog"
      >
        <header className="book-reader-header">
          <div className="book-reader-header-main">
            <span className="book-reader-pdf-badge" aria-hidden="true">
              PDF
            </span>
            <div className="book-reader-title-wrap">
              <h2 id="book-pdf-reader-title" className="book-reader-title">
                {title}
              </h2>
              <p className="book-reader-meta">
                {file.name} · {formatBytes(file.size)}
              </p>
            </div>
          </div>

          <div className="book-reader-tools">
            {objectUrl && (
              <>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-pressed={isFullscreen}
                  className="book-reader-tool-button"
                  aria-label={isFullscreen ? "Exit full screen" : "Full screen"}
                  title={isFullscreen ? "Exit full screen (F)" : "Full screen (F)"}
                >
                  {isFullscreen ? (
                    <FiMinimize2 aria-hidden="true" />
                  ) : (
                    <FiMaximize2 aria-hidden="true" />
                  )}
                  <span className="book-reader-tool-label">
                    {isFullscreen ? "Exit full screen" : "Full screen"}
                  </span>
                </button>
                <a
                  href={objectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="book-reader-tool-button"
                  aria-label="Open PDF in a new tab"
                  title="Open in new tab"
                >
                  <FiExternalLink aria-hidden="true" />
                  <span className="book-reader-tool-label">Open</span>
                </a>
                <a
                  href={objectUrl}
                  download={file.name}
                  className="book-reader-tool-button"
                  aria-label={`Download ${file.name}`}
                  title="Download PDF"
                >
                  <FiDownload aria-hidden="true" />
                  <span className="book-reader-tool-label">Download</span>
                </a>
              </>
            )}
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="book-reader-close-button"
              aria-label="Close PDF reader"
              title="Close (Esc)"
            >
              <FiX aria-hidden="true" />
              <span className="book-reader-close-label">Close</span>
            </button>
          </div>
        </header>

        <div className="book-reader-viewer">
          {objectUrl ? (
            <>
              {!loaded && (
                <div className="book-reader-loading" role="status">
                  <span className="book-reader-spinner" aria-hidden="true" />
                  <span>Opening PDF…</span>
                </div>
              )}
              <iframe
                key={objectUrl}
                src={`${objectUrl}#view=FitH`}
                title={`PDF reader: ${title}`}
                className={`book-reader-frame${
                  loaded ? ` book-reader-frame-loaded` : ""
                }`}
                onLoad={() => setLoaded(true)}
              />
            </>
          ) : (
            <div className="book-reader-fallback">
              <span className="book-reader-fallback-icon-wrap">
                <FiFileText className="book-reader-fallback-icon" aria-hidden="true" />
              </span>
              <div>
                <p className="book-reader-fallback-title">
                  This PDF could not be opened in the reader.
                </p>
                <p className="book-reader-fallback-text">
                  The saved file may be incomplete. Try downloading it instead.
                </p>
              </div>
              <a
                href={file.dataUrl}
                download={file.name}
                className="book-reader-fallback-button"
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
