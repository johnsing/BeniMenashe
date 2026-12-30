"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiDownload,
  FiFileText,
  FiMaximize2,
  FiMinimize2,
  FiX,
} from "react-icons/fi";
import {
  ReactReader,
  type IEpubViewStyle,
  type IReactReaderStyle,
} from "react-reader";
import { dataUrlToArrayBuffer, formatBytes, type BookFile } from "@/lib/bookLibrary";

const LOCATION_STORAGE_KEY = "n-menashe:book-reader:locations:v1";
const TOC_WIDTH = "min(280px, 70vw)";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "iframe",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

const EPUB_VIEW_STYLES: IEpubViewStyle = {
  viewHolder: {
    position: "relative",
    height: "100%",
    width: "100%",
  },
  view: {
    height: "100%",
    width: "100%",
  },
};

const READER_STYLES: IReactReaderStyle = {
  container: {
    position: "relative",
    height: "100%",
    width: "100%",
    overflow: "hidden",
  },
  readerArea: {
    position: "relative",
    zIndex: 1,
    height: "100%",
    width: "100%",
    backgroundColor: "var(--surface)",
    transition: "transform 0.3s ease",
  },
  containerExpanded: {
    transform: `translateX(${TOC_WIDTH})`,
  },
  titleArea: {
    position: "absolute",
    top: 15,
    left: 60,
    right: 60,
    zIndex: 2,
    color: "var(--muted)",
    fontFamily: "var(--hebrew-serif), Georgia, serif",
    fontSize: "0.95rem",
    fontWeight: 700,
    lineHeight: 1.4,
    textAlign: "center",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    pointerEvents: "none",
  },
  reader: {
    position: "absolute",
    top: 52,
    left: "clamp(12px, 4vw, 52px)",
    right: "clamp(12px, 4vw, 52px)",
    bottom: 18,
  },
  swipeWrapper: {
    position: "absolute",
    inset: 0,
    zIndex: 4,
  },
  prev: {
    left: 4,
  },
  next: {
    right: 4,
  },
  arrow: {
    position: "absolute",
    top: "50%",
    zIndex: 3,
    display: "grid",
    placeItems: "center",
    width: 34,
    height: 46,
    marginTop: -23,
    padding: 0,
    border: "1px solid var(--border)",
    borderRadius: 10,
    background: "color-mix(in srgb, var(--bg) 82%, transparent)",
    color: "var(--muted)",
    fontFamily: "Georgia, serif",
    fontSize: 26,
    fontWeight: 400,
    lineHeight: 1,
    cursor: "pointer",
    userSelect: "none",
    appearance: "none",
  },
  arrowHover: {
    color: "var(--fg)",
  },
  toc: {},
  tocBackground: {
    position: "absolute",
    left: TOC_WIDTH,
    top: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
    background: "rgb(9 9 11 / 0.38)",
  },
  tocArea: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    zIndex: 0,
    width: TOC_WIDTH,
    padding: "10px 0",
    overflowY: "auto",
    borderRight: "1px solid var(--border)",
    background: "var(--surface)",
    WebkitOverflowScrolling: "touch",
  },
  tocAreaButton: {
    display: "block",
    width: "100%",
    padding: "0.75rem 1rem",
    border: 0,
    borderBottom: "1px solid var(--border)",
    background: "none",
    color: "var(--fg)",
    fontFamily: "inherit",
    fontSize: "0.82rem",
    fontWeight: 600,
    lineHeight: 1.4,
    textAlign: "left",
    cursor: "pointer",
    boxSizing: "border-box",
  },
  tocButton: {
    position: "absolute",
    top: 11,
    left: 10,
    zIndex: 3,
    width: 34,
    height: 34,
    padding: 0,
    border: "1px solid var(--border)",
    borderRadius: 10,
    background: "var(--bg)",
    cursor: "pointer",
  },
  tocButtonExpanded: {
    border: "1px solid var(--accent-strong)",
    background: "var(--accent-soft)",
  },
  tocButtonBar: {
    position: "absolute",
    left: "50%",
    width: "54%",
    height: 2,
    marginLeft: "-27%",
    borderRadius: 2,
    background: "var(--fg)",
    transition: "all 0.35s ease",
  },
  tocButtonBarTop: {
    top: "37%",
  },
  tocButtonBottom: {
    top: "62%",
  },
  loadingView: {
    position: "absolute",
    inset: 0,
  },
  errorView: {
    position: "absolute",
    inset: 0,
  },
};

function readSavedLocation(fileId: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    const value = (parsed as Record<string, unknown>)[fileId];
    return typeof value === "string" && value ? value : null;
  } catch {
    return null;
  }
}

function writeSavedLocation(fileId: string, location: string): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(LOCATION_STORAGE_KEY);
    let map: Record<string, unknown> = {};
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        map = parsed as Record<string, unknown>;
      }
    }
    map[fileId] = location;
    window.localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Reading progress is optional; ignore storage errors.
  }
}

export default function EpubReader({
  file,
  onClose,
}: {
  file: BookFile;
  onClose: () => void;
}) {
  // This component only mounts in the browser after the user picks a saved
  // EPUB. Passing the decoded ArrayBuffer directly to react-reader avoids blob
  // URLs without an .epub extension, which epub.js would treat as a directory.
  const [bookData] = useState<ArrayBuffer | null>(() => {
    try {
      return dataUrlToArrayBuffer(file.dataUrl);
    } catch {
      return null;
    }
  });

  const [location, setLocation] = useState<string | null>(() =>
    readSavedLocation(file.id),
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const handleLocationChanged = useCallback(
    (next: string) => {
      setLocation(next);
      writeSavedLocation(file.id, next);
    },
    [file.id],
  );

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

  const loadingView = (
    <div className="book-reader-status" role="status">
      <span className="book-reader-spinner" aria-hidden="true" />
      <span>Opening EPUB…</span>
    </div>
  );

  const errorView = (
    <div
      className="book-reader-status book-reader-status-error"
      role="alert"
    >
      <span className="book-reader-fallback-icon-wrap">
        <FiFileText
          className="book-reader-fallback-icon"
          aria-hidden="true"
        />
      </span>
      <div>
        <p className="book-reader-fallback-title">
          This EPUB could not be opened.
        </p>
        <p className="book-reader-fallback-text">
          The saved file may be incomplete or not a valid EPUB. Try
          downloading it and opening it in another app.
        </p>
      </div>
    </div>
  );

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
        aria-labelledby="book-epub-reader-title"
        lang="en"
        dir="ltr"
        className="book-reader-dialog"
      >
        <header className="book-reader-header">
          <div className="book-reader-header-main">
            <span className="book-reader-format-badge" aria-hidden="true">
              EPUB
            </span>
            <div className="book-reader-title-wrap">
              <h2 id="book-epub-reader-title" className="book-reader-title">
                {title}
              </h2>
              <p className="book-reader-meta">
                {file.name} · {formatBytes(file.size)}
              </p>
            </div>
          </div>

          <div className="book-reader-tools">
            {bookData && (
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
                  href={file.dataUrl}
                  download={file.name}
                  className="book-reader-tool-button"
                  aria-label={`Download ${file.name}`}
                  title="Download EPUB"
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
              aria-label="Close EPUB reader"
              title="Close (Esc)"
            >
              <FiX aria-hidden="true" />
              <span className="book-reader-close-label">Close</span>
            </button>
          </div>
        </header>

        <div className="book-reader-viewer" data-lenis-prevent>
          {bookData ? (
            <ReactReader
              url={bookData}
              location={location}
              locationChanged={handleLocationChanged}
              readerStyles={READER_STYLES}
              epubViewStyles={EPUB_VIEW_STYLES}
              epubOptions={{ allowPopups: false }}
              loadingView={loadingView}
              errorView={errorView}
              showToc
            />
          ) : (
            <div className="book-reader-fallback">
              <span className="book-reader-fallback-icon-wrap">
                <FiFileText
                  className="book-reader-fallback-icon"
                  aria-hidden="true"
                />
              </span>
              <div>
                <p className="book-reader-fallback-title">
                  This EPUB could not be opened in the reader.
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
