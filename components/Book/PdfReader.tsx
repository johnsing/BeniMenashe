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
import styles from "./PdfReader.module.css";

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
      className={styles.overlay}
      data-lenis-prevent
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-pdf-reader-title"
        className={styles.dialog}
      >
        <header className={styles.dialogHeader}>
          <div className={styles.headerMain}>
            <span className={styles.pdfBadge}>PDF</span>
            <div className={styles.titleWrap}>
              <h2 id="book-pdf-reader-title" className={styles.title}>
                {title}
              </h2>
              <p className={styles.meta}>
                {file.name} · {formatBytes(file.size)}
              </p>
            </div>
          </div>

          <div className={styles.tools}>
            {objectUrl && (
              <>
                <a
                  href={objectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.toolButton}
                >
                  <FiExternalLink aria-hidden="true" />
                  <span className={styles.openFull}>Open in new tab</span>
                  <span className={styles.openShort}>Open</span>
                </a>
                <a
                  href={objectUrl}
                  download={file.name}
                  className={styles.toolButton}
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
              className={styles.closeButton}
              aria-label="Close PDF reader"
            >
              <FiX aria-hidden="true" />
              Close
            </button>
          </div>
        </header>

        <div className={styles.viewer}>
          {objectUrl ? (
            <iframe
              key={objectUrl}
              src={objectUrl}
              title={`PDF reader: ${title}`}
              className={styles.frame}
            />
          ) : (
            <div className={styles.fallback}>
              <FiFileText
                className={styles.fallbackIcon}
                aria-hidden="true"
              />
              <div>
                <p className={styles.fallbackTitle}>
                  This PDF could not be opened in the reader.
                </p>
                <p className={styles.fallbackText}>
                  The saved file may be incomplete. Try downloading it instead.
                </p>
              </div>
              <a
                href={file.dataUrl}
                download={file.name}
                className={styles.fallbackButton}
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
