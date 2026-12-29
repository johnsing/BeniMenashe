'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  FiBookOpen,
  FiDownload,
  FiFileText,
  FiFolder,
  FiHardDrive,
  FiLock,
  FiTrash2,
  FiUploadCloud,
} from 'react-icons/fi';
import PdfReader from '@/components/Book/PdfReader';
import UploadModal from '@/components/Book/UploadModal';
import {
  MAX_LOCAL_FILE_BYTES,
  type BookFile,
  type BookLibrary,
  formatBytes,
  isPdfFile,
  isStorageQuotaError,
  readBookLibrary,
  writeBookLibrary,
} from '@/lib/bookLibrary';
import styles from './page.module.css';

function storageErrorMessage(error: unknown): string {
  if (isStorageQuotaError(error)) {
    return 'Browser storage is full. Delete a saved file or choose a smaller file and try again.';
  }
  return 'Could not update local storage in this browser.';
}

export default function UploadPage() {
  const [library, setLibrary] = useState<BookLibrary | null>(null);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [readerFile, setReaderFile] = useState<BookFile | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  useEffect(() => {
    // localStorage is only available after mount; loading here avoids SSR
    // hydration mismatches between the server HTML and the saved library.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLibrary(readBookLibrary());
  }, []);

  const folders = library?.folders ?? [];
  const savedFiles = library?.files ?? [];

  const closeReader = useCallback(() => setReaderFile(null), []);
  const closeUpload = useCallback(() => setUploadOpen(false), []);
  const handleLibraryChange = useCallback(
    (next: BookLibrary) => setLibrary(next),
    [],
  );

  const folderNameFor = (file: BookFile) =>
    file.folderId
      ? (folders.find((folder) => folder.id === file.folderId)?.name ??
        'Library')
      : 'Library';

  const handleDeleteFile = (file: BookFile) => {
    const label = file.title || file.name;
    const confirmed = window.confirm(
      `Delete “${label}” from this browser? This cannot be undone.`,
    );
    if (!confirmed) return;

    const current = readBookLibrary();
    const next: BookLibrary = {
      folders: current.folders,
      files: current.files.filter((item) => item.id !== file.id),
    };

    try {
      writeBookLibrary(next);
    } catch (error) {
      setLibraryError(storageErrorMessage(error));
      return;
    }

    setLibrary(next);
    setReaderFile((open) => (open?.id === file.id ? null : open));
    setLibraryError(null);
  };

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        {/* Hero */}
        <header className={styles.hero}>
          <span aria-hidden="true" className={styles.orbTop} />
          <span aria-hidden="true" className={styles.orbBottom} />

          <div className={styles.heroContent}>
            <div className={styles.heroTop}>
              <span className={styles.privacyPill}>
                <FiLock aria-hidden="true" />
                Private to this browser
              </span>
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={uploadOpen}
                className={styles.heroUploadButton}
              >
                <FiUploadCloud aria-hidden="true" />
                Upload
              </button>
            </div>

            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}>Local Library</p>
              <h1 className={styles.title}>Upload to Library</h1>
              <p className={styles.subtitle}>
                Add PDFs, books, or notes and read them right here. Everything is
                stored privately in this browser with localStorage — no server
                upload.
              </p>
            </div>

            <dl className={styles.stats}>
              {[
                { label: 'Saved files', value: savedFiles.length },
                { label: 'Folders', value: folders.length },
                {
                  label: 'Max file size',
                  value: formatBytes(MAX_LOCAL_FILE_BYTES),
                },
              ].map((stat) => (
                <div key={stat.label} className={styles.statCard}>
                  <dt className={styles.statLabel}>{stat.label}</dt>
                  <dd className={styles.statValue}>{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </header>

        <div className={styles.layout}>
          {/* Saved Library */}
          <aside className={styles.sidebar}>
            <section
              aria-labelledby="book-saved-title"
              className={`${styles.card} ${styles.savedSection}`}
            >
              <div className={styles.savedHead}>
                <span className={styles.savedIconWrap}>
                  <FiHardDrive aria-hidden="true" />
                </span>
                <div className={styles.savedHeadText}>
                  <h2 id="book-saved-title" className={styles.savedTitle}>
                    Saved in this browser
                  </h2>
                  <p className={styles.savedMeta}>
                    localStorage · {savedFiles.length}{' '}
                    {savedFiles.length === 1 ? 'file' : 'files'}
                  </p>
                </div>
                <span className={styles.savedCount}>{savedFiles.length}</span>
              </div>

              {libraryError && (
                <p role="alert" className={styles.libraryError}>
                  {libraryError}
                </p>
              )}

              {library === null ? (
                <div className={styles.loading}>Loading saved library...</div>
              ) : savedFiles.length === 0 ? (
                <div className={styles.emptyWrap}>
                  <div className={styles.emptyCard}>
                    <span className={styles.emptyIconWrap}>
                      <FiFileText aria-hidden="true" />
                    </span>
                    <p className={styles.emptyTitle}>No saved files yet</p>
                    <p className={styles.emptyText}>
                      Click Upload to add a PDF to read here, or save other files
                      for later.
                    </p>
                  </div>
                </div>
              ) : (
                <ul className={styles.savedList}>
                  {savedFiles.map((file) => {
                    const label = file.title || file.name;
                    const pdf = isPdfFile(file);
                    return (
                      <li key={file.id} className={styles.savedItem}>
                        <div className={styles.savedItemTop}>
                          <span className={styles.fileExtBadge}>
                            {file.ext}
                          </span>
                          <div className={styles.savedItemBody}>
                            <p className={styles.savedItemTitle} title={label}>
                              {label}
                            </p>
                            <p
                              className={styles.savedItemName}
                              title={file.name}
                            >
                              {file.name} · {formatBytes(file.size)}
                            </p>
                            <div className={styles.savedFolderRow}>
                              <span className={styles.folderPill}>
                                <FiFolder aria-hidden="true" />
                                <span className={styles.truncateChild}>
                                  {folderNameFor(file)}
                                </span>
                              </span>
                            </div>
                            {file.description && (
                              <p className={styles.savedDescription}>
                                {file.description}
                              </p>
                            )}
                            {file.tags.length > 0 && (
                              <div className={styles.savedTags}>
                                {file.tags.map((tag) => (
                                  <span key={tag} className={styles.savedTag}>
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteFile(file)}
                            aria-label={`Delete ${label}`}
                            title="Delete saved file"
                            className={styles.iconButton}
                          >
                            <FiTrash2 aria-hidden="true" />
                          </button>
                        </div>

                        <div className={styles.savedActions}>
                          {pdf && (
                            <button
                              type="button"
                              onClick={() => setReaderFile(file)}
                              className={`${styles.primaryButton} ${styles.savedActionButton}`}
                            >
                              <FiBookOpen aria-hidden="true" />
                              Read PDF
                            </button>
                          )}
                          <a
                            href={file.dataUrl}
                            download={file.name}
                            className={`${styles.secondaryButton} ${styles.savedActionButton}`}
                          >
                            <FiDownload aria-hidden="true" />
                            Download
                          </a>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </div>

      {readerFile && (
        <PdfReader
          key={readerFile.id}
          file={readerFile}
          onClose={closeReader}
        />
      )}

      {uploadOpen && (
        <UploadModal
          folders={folders}
          onLibraryChange={handleLibraryChange}
          onClose={closeUpload}
        />
      )}
    </div>
  );
}
