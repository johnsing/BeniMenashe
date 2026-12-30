"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  FiAlertCircle,
  FiBookOpen,
  FiCheckCircle,
  FiChevronDown,
  FiDownload,
  FiFileText,
  FiFolder,
  FiFolderPlus,
  FiGrid,
  FiHardDrive,
  FiInbox,
  FiList,
  FiLock,
  FiSearch,
  FiTrash2,
  FiUploadCloud,
  FiX,
} from "react-icons/fi";
import PdfReader from "./PdfReader";
import UploadModal from "./UploadModal";
import {
  MAX_LOCAL_FILE_BYTES,
  type BookFile,
  type BookFolder,
  type BookLibrary as BookLibraryData,
  createRecordId,
  formatBytes,
  isPdfFile,
  isStorageQuotaError,
  readBookLibrary,
  writeBookLibrary,
} from "@/lib/bookLibrary";
import styles from "./BookLibrary.module.css";

type SortKey = "newest" | "oldest" | "title" | "largest";
type ViewMode = "grid" | "list";
type CoverPalette = "amber" | "indigo" | "emerald" | "rose" | "teal" | "plum";

const MAX_FOLDER_NAME_LENGTH = 40;
const IMAGE_EXTENSIONS = new Set(["PNG", "JPG", "JPEG", "SVG", "GIF", "WEBP"]);
const COVER_PALETTES: CoverPalette[] = [
  "amber",
  "indigo",
  "emerald",
  "rose",
  "teal",
  "plum",
];
const PALETTE_CLASS: Record<CoverPalette, string> = {
  amber: styles.paletteAmber,
  indigo: styles.paletteIndigo,
  emerald: styles.paletteEmerald,
  rose: styles.paletteRose,
  teal: styles.paletteTeal,
  plum: styles.palettePlum,
};

function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function paletteFor(file: BookFile): CoverPalette {
  const seed = file.id || file.name;
  return COVER_PALETTES[hashString(seed) % COVER_PALETTES.length];
}

function storageErrorMessage(error: unknown): string {
  if (isStorageQuotaError(error)) {
    return "Browser storage is full. Delete a saved file or choose a smaller file and try again.";
  }
  return "Could not update local storage in this browser.";
}

function BookCard({
  file,
  folderName,
  view,
  onRead,
  onDelete,
}: {
  file: BookFile;
  folderName: string;
  view: ViewMode;
  onRead: (file: BookFile) => void;
  onDelete: (file: BookFile) => void;
}) {
  const label = file.title || file.name;
  const pdf = isPdfFile(file);
  const isImage = IMAGE_EXTENSIONS.has(file.ext.toUpperCase());
  const palette = PALETTE_CLASS[paletteFor(file)];

  const cover = (
    <span className={`${styles.cover} ${palette}`}>
      {isImage && (
        <span
          className={styles.coverImage}
          style={{ backgroundImage: `url(${JSON.stringify(file.dataUrl)})` }}
          aria-hidden="true"
        />
      )}
      <span className={styles.coverShade} aria-hidden="true" />
      <span className={styles.coverTop}>
        <span className={styles.coverBadge}>{file.ext}</span>
        {pdf && (
          <span className={styles.coverHint}>
            <FiBookOpen aria-hidden="true" />
            Read
          </span>
        )}
      </span>
      {!isImage && (
        <span className={styles.coverCenter}>
          {pdf ? (
            <FiBookOpen className={styles.coverGlyph} aria-hidden="true" />
          ) : (
            <FiFileText className={styles.coverGlyph} aria-hidden="true" />
          )}
          <span className={styles.coverTitle}>{label}</span>
        </span>
      )}
    </span>
  );

  return (
    <article
      className={`${styles.card}${view === "list" ? ` ${styles.cardList}` : ""}`}
    >
      {pdf ? (
        <button
          type="button"
          onClick={() => onRead(file)}
          className={`${styles.coverLink} ${styles.coverButton}`}
          aria-label={`Open ${label} in the PDF reader`}
        >
          {cover}
        </button>
      ) : (
        <div className={styles.coverLink}>{cover}</div>
      )}

      <div className={styles.cardBody}>
        <div className={styles.cardMetaRow}>
          <span className={styles.folderChip} title={`Folder: ${folderName}`}>
            <FiFolder aria-hidden="true" />
            <span>{folderName}</span>
          </span>
          <span className={styles.fileSize} title={formatBytes(file.size)}>
            {formatBytes(file.size)}
          </span>
        </div>

        <h3 className={styles.cardTitle} title={label}>
          {label}
        </h3>

        {file.description && (
          <p className={styles.cardDesc}>{file.description}</p>
        )}

        {file.tags.length > 0 && (
          <ul className={styles.tagList} aria-label="Tags">
            {file.tags.slice(0, 4).map((tag) => (
              <li key={tag} className={styles.tag}>
                #{tag}
              </li>
            ))}
            {file.tags.length > 4 && (
              <li className={styles.tagMore}>+{file.tags.length - 4}</li>
            )}
          </ul>
        )}

        <div className={styles.cardActions}>
          {pdf ? (
            <button
              type="button"
              onClick={() => onRead(file)}
              className={styles.readButton}
            >
              <FiBookOpen aria-hidden="true" />
              Read PDF
            </button>
          ) : (
            <a
              href={file.dataUrl}
              download={file.name}
              className={styles.downloadButton}
            >
              <FiDownload aria-hidden="true" />
              Download
            </a>
          )}
          {pdf && (
            <a
              href={file.dataUrl}
              download={file.name}
              className={styles.iconAction}
              aria-label={`Download ${label}`}
              title="Download file"
            >
              <FiDownload aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            onClick={() => onDelete(file)}
            className={`${styles.iconAction} ${styles.deleteAction}`}
            aria-label={`Delete ${label}`}
            title="Delete book"
          >
            <FiTrash2 aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

export default function BookLibrary() {
  const [library, setLibrary] = useState<BookLibraryData | null>(null);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [readerFile, setReaderFile] = useState<BookFile | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFolderId, setUploadFolderId] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [folderFilter, setFolderFilter] = useState("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [view, setView] = useState<ViewMode>("grid");

  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [folderError, setFolderError] = useState<string | null>(null);

  useEffect(() => {
    // localStorage is only available after mount; loading here avoids SSR
    // hydration mismatches between the server HTML and the saved library.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLibrary(readBookLibrary());
  }, []);

  const folders = useMemo(() => library?.folders ?? [], [library]);
  const savedFiles = useMemo(() => library?.files ?? [], [library]);

  const pdfCount = useMemo(
    () => savedFiles.filter(isPdfFile).length,
    [savedFiles],
  );

  const totalBytes = useMemo(
    () => savedFiles.reduce((sum, file) => sum + file.size, 0),
    [savedFiles],
  );

  const unfiledCount = useMemo(() => {
    const ids = new Set(folders.map((folder) => folder.id));
    return savedFiles.filter(
      (file) => !file.folderId || !ids.has(file.folderId),
    ).length;
  }, [savedFiles, folders]);

  const folderCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const folder of folders) counts.set(folder.id, 0);
    for (const file of savedFiles) {
      if (file.folderId && counts.has(file.folderId)) {
        counts.set(file.folderId, (counts.get(file.folderId) ?? 0) + 1);
      }
    }
    return counts;
  }, [folders, savedFiles]);

  const activeFolder = useMemo(() => {
    if (folderFilter === "all" || folderFilter === "unfiled") return folderFilter;
    return folders.some((folder) => folder.id === folderFilter)
      ? folderFilter
      : "all";
  }, [folderFilter, folders]);

  const activeFolderRecord = useMemo(
    () =>
      activeFolder !== "all" && activeFolder !== "unfiled"
        ? (folders.find((folder) => folder.id === activeFolder) ?? null)
        : null,
    [activeFolder, folders],
  );

  const activeFolderLabel =
    activeFolder === "all"
      ? "All books"
      : activeFolder === "unfiled"
        ? "Unfiled"
        : (activeFolderRecord?.name ?? "All books");

  const recentPdf = useMemo(() => {
    const pdfs = savedFiles
      .filter(isPdfFile)
      .sort((a, b) => b.createdAt - a.createdAt);
    return pdfs[0] ?? null;
  }, [savedFiles]);

  const visibleFiles = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const folderIds = new Set(folders.map((folder) => folder.id));

    const rows = savedFiles.filter((file) => {
      if (activeFolder === "unfiled") {
        if (file.folderId && folderIds.has(file.folderId)) return false;
      } else if (activeFolder !== "all" && file.folderId !== activeFolder) {
        return false;
      }

      if (!needle) return true;

      const folderName = file.folderId
        ? (folders.find((folder) => folder.id === file.folderId)?.name ?? "")
        : "";
      return (
        (file.title || file.name).toLowerCase().includes(needle) ||
        file.name.toLowerCase().includes(needle) ||
        file.description.toLowerCase().includes(needle) ||
        folderName.toLowerCase().includes(needle) ||
        file.tags.some((tag) => tag.toLowerCase().includes(needle))
      );
    });

    return rows.sort((a, b) => {
      switch (sort) {
        case "oldest":
          return a.createdAt - b.createdAt;
        case "title":
          return (a.title || a.name).localeCompare(b.title || b.name, undefined, {
            sensitivity: "base",
          });
        case "largest":
          return b.size - a.size;
        default:
          return b.createdAt - a.createdAt;
      }
    });
  }, [savedFiles, folders, activeFolder, query, sort]);

  const closeReader = useCallback(() => setReaderFile(null), []);
  const closeUpload = useCallback(() => setUploadOpen(false), []);
  const handleLibraryChange = useCallback(
    (next: BookLibraryData) => setLibrary(next),
    [],
  );

  const openUpload = useCallback(
    (folderId?: string | null) => {
      const target =
        folderId ??
        (activeFolder !== "all" && activeFolder !== "unfiled"
          ? activeFolder
          : null);
      setUploadFolderId(target);
      setUploadOpen(true);
    },
    [activeFolder],
  );

  const folderNameFor = (file: BookFile) =>
    file.folderId
      ? (folders.find((folder) => folder.id === file.folderId)?.name ??
        "Unfiled")
      : "Unfiled";

  const handleDeleteFile = (file: BookFile) => {
    const label = file.title || file.name;
    const confirmed = window.confirm(
      `Delete “${label}” from this browser? This cannot be undone.`,
    );
    if (!confirmed) return;

    const current = readBookLibrary();
    const next: BookLibraryData = {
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

  const cancelNewFolder = () => {
    setCreatingFolder(false);
    setNewFolderName("");
    setFolderError(null);
  };

  const handleCreateFolder = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) {
      setFolderError("Enter a folder name first.");
      return;
    }

    const current = readBookLibrary();
    const duplicate = current.folders.some(
      (folder) => folder.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (duplicate) {
      setFolderError(`A folder named “${trimmed}” already exists.`);
      return;
    }

    const folder: BookFolder = {
      id: createRecordId("folder"),
      name: trimmed,
      createdAt: Date.now(),
    };
    const next: BookLibraryData = {
      folders: [...current.folders, folder],
      files: current.files,
    };

    try {
      writeBookLibrary(next);
    } catch (error) {
      setFolderError(storageErrorMessage(error));
      return;
    }

    setLibrary(next);
    setFolderFilter(folder.id);
    setNewFolderName("");
    setFolderError(null);
    setCreatingFolder(false);
    setLibraryError(null);
  };

  const handleDeleteFolder = (folder: BookFolder) => {
    const confirmed = window.confirm(
      `Delete folder “${folder.name}”? Files inside it stay in Library.`,
    );
    if (!confirmed) return;

    const current = readBookLibrary();
    const next: BookLibraryData = {
      folders: current.folders.filter((item) => item.id !== folder.id),
      files: current.files.map((file) =>
        file.folderId === folder.id ? { ...file, folderId: null } : file,
      ),
    };

    try {
      writeBookLibrary(next);
    } catch (error) {
      setLibraryError(storageErrorMessage(error));
      return;
    }

    setLibrary(next);
    setFolderFilter((previous) => (previous === folder.id ? "all" : previous));
    setLibraryError(null);
  };

  const clearFilters = () => {
    setQuery("");
    setFolderFilter("all");
  };

  const storageValue = library ? formatBytes(totalBytes) : "—";

  return (
    <div className={styles.library} lang="en" dir="ltr">
      <header className={styles.hero}>
        <span className={styles.heroMark} lang="he" dir="rtl" aria-hidden="true">
          ספרייה
        </span>

        <div className={styles.heroTop}>
          <span className={styles.privacyPill}>
            <FiLock aria-hidden="true" />
            Private to this browser
          </span>
          {library && savedFiles.length > 0 && (
            <span className={styles.heroMeta}>
              {savedFiles.length} {savedFiles.length === 1 ? "book" : "books"} ·{" "}
              {formatBytes(totalBytes)} on this device
            </span>
          )}
        </div>

        <div className={styles.heroMain}>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>Personal Collection</p>
            <h1 className={styles.title}>Book Library</h1>
            <p className={styles.subtitle}>
              Keep your PDFs, sefarim and study notes together in one calm place.
              Open any PDF in the built-in reader — files stay in this browser
              and never leave your device.
            </p>
            <div className={styles.heroActions}>
              <button
                type="button"
                onClick={() => openUpload()}
                className={styles.btnPrimary}
                aria-haspopup="dialog"
                aria-expanded={uploadOpen}
              >
                <FiUploadCloud aria-hidden="true" />
                Upload Book
              </button>
              {recentPdf && (
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => setReaderFile(recentPdf)}
                >
                  <FiBookOpen aria-hidden="true" />
                  Continue reading
                </button>
              )}
            </div>
          </div>

          <dl className={styles.stats} aria-label="Library summary">
            <div className={styles.statTile}>
              <dt>Books</dt>
              <dd>{library ? savedFiles.length : "—"}</dd>
            </div>
            <div className={styles.statTile}>
              <dt>PDFs</dt>
              <dd>{library ? pdfCount : "—"}</dd>
            </div>
            <div className={styles.statTile}>
              <dt>Folders</dt>
              <dd>{library ? folders.length : "—"}</dd>
            </div>
            <div className={styles.statTile}>
              <dt>Storage</dt>
              <dd>{storageValue}</dd>
            </div>
          </dl>
        </div>
      </header>

      {library === null ? (
        <div className={styles.loadingWrap} role="status" aria-live="polite">
          <span className={styles.srOnly}>Loading saved library…</span>
          <div className={styles.skeletonGrid} aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className={styles.skeletonCard}>
                <div className={styles.skeletonCover} />
                <div className={styles.skeletonLine} />
                <div
                  className={`${styles.skeletonLine} ${styles.skeletonLineShort}`}
                />
                <div className={styles.skeletonButton} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className={styles.workspace}>
          <aside className={styles.sidebar}>
            <div className={styles.folderPanel}>
              <div className={styles.folderPanelHead}>
                <h2 className={styles.folderPanelTitle}>Folders</h2>
                <button
                  type="button"
                  className={styles.newFolderToggle}
                  onClick={() => {
                    if (creatingFolder) {
                      cancelNewFolder();
                    } else {
                      setCreatingFolder(true);
                      setFolderError(null);
                    }
                  }}
                  aria-expanded={creatingFolder}
                  aria-controls="new-folder-form"
                >
                  {creatingFolder ? (
                    <FiX aria-hidden="true" />
                  ) : (
                    <FiFolderPlus aria-hidden="true" />
                  )}
                  {creatingFolder ? "Cancel" : "New folder"}
                </button>
              </div>

              <nav className={styles.folderList} aria-label="Filter by folder">
                <div
                  className={`${styles.folderItem}${
                    activeFolder === "all" ? ` ${styles.folderItemActive}` : ""
                  }`}
                >
                  <button
                    type="button"
                    className={styles.folderSelect}
                    aria-pressed={activeFolder === "all"}
                    onClick={() => setFolderFilter("all")}
                  >
                    <FiBookOpen aria-hidden="true" />
                    <span className={styles.folderName}>All books</span>
                    <span className={styles.folderCount}>
                      {savedFiles.length}
                    </span>
                  </button>
                </div>

                <div
                  className={`${styles.folderItem}${
                    activeFolder === "unfiled"
                      ? ` ${styles.folderItemActive}`
                      : ""
                  }`}
                >
                  <button
                    type="button"
                    className={styles.folderSelect}
                    aria-pressed={activeFolder === "unfiled"}
                    onClick={() => setFolderFilter("unfiled")}
                  >
                    <FiInbox aria-hidden="true" />
                    <span className={styles.folderName}>Unfiled</span>
                    <span className={styles.folderCount}>{unfiledCount}</span>
                  </button>
                </div>

                {folders.map((folder) => {
                  const active = activeFolder === folder.id;
                  return (
                    <div
                      key={folder.id}
                      className={`${styles.folderItem}${
                        active ? ` ${styles.folderItemActive}` : ""
                      }`}
                    >
                      <button
                        type="button"
                        className={styles.folderSelect}
                        aria-pressed={active}
                        onClick={() => setFolderFilter(folder.id)}
                      >
                        <FiFolder aria-hidden="true" />
                        <span className={styles.folderName}>{folder.name}</span>
                        <span className={styles.folderCount}>
                          {folderCounts.get(folder.id) ?? 0}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={styles.folderDelete}
                        onClick={() => handleDeleteFolder(folder)}
                        aria-label={`Delete folder ${folder.name}`}
                        title={`Delete folder ${folder.name}`}
                      >
                        <FiX aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </nav>

              {creatingFolder && (
                <form
                  id="new-folder-form"
                  className={styles.newFolderForm}
                  onSubmit={handleCreateFolder}
                >
                  <input
                    type="text"
                    className={styles.folderInput}
                    value={newFolderName}
                    maxLength={MAX_FOLDER_NAME_LENGTH}
                    placeholder="Folder name"
                    aria-label="New folder name"
                    autoFocus
                    onChange={(event) => {
                      setNewFolderName(event.target.value);
                      setFolderError(null);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        event.preventDefault();
                        cancelNewFolder();
                      }
                    }}
                  />
                  <button
                    type="submit"
                    className={styles.folderAddButton}
                    disabled={!newFolderName.trim()}
                  >
                    Add
                  </button>
                </form>
              )}

              {folderError && (
                <p role="alert" className={styles.folderError}>
                  {folderError}
                </p>
              )}
            </div>

            <p className={styles.sidebarNote}>
              <FiHardDrive aria-hidden="true" />
              Saved in localStorage on this device. Nothing is uploaded to a
              server.
            </p>
          </aside>

          <section className={styles.main} aria-label="Saved books">
            {savedFiles.length > 0 && (
              <div className={styles.toolbar}>
                <div className={styles.searchBox}>
                  <FiSearch className={styles.searchIcon} aria-hidden="true" />
                  <input
                    type="search"
                    className={styles.searchInput}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search titles, tags and folders…"
                    aria-label="Search library"
                  />
                  {query && (
                    <button
                      type="button"
                      className={styles.searchClear}
                      onClick={() => setQuery("")}
                      aria-label="Clear search"
                    >
                      <FiX aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className={styles.toolbarControls}>
                  <label className={styles.sortWrap}>
                    <span className={styles.srOnly}>Sort books</span>
                    <select
                      className={styles.sortSelect}
                      value={sort}
                      onChange={(event) =>
                        setSort(event.target.value as SortKey)
                      }
                    >
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                      <option value="title">Title A–Z</option>
                      <option value="largest">Largest first</option>
                    </select>
                    <FiChevronDown
                      className={styles.sortChevron}
                      aria-hidden="true"
                    />
                  </label>

                  <div
                    className={styles.viewToggle}
                    role="group"
                    aria-label="Layout"
                  >
                    <button
                      type="button"
                      className={styles.viewButton}
                      aria-pressed={view === "grid"}
                      aria-label="Grid view"
                      title="Grid view"
                      onClick={() => setView("grid")}
                    >
                      <FiGrid aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className={styles.viewButton}
                      aria-pressed={view === "list"}
                      aria-label="List view"
                      title="List view"
                      onClick={() => setView("list")}
                    >
                      <FiList aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {libraryError && (
              <div className={styles.errorBanner} role="alert">
                <FiAlertCircle aria-hidden="true" />
                <span>{libraryError}</span>
                <button
                  type="button"
                  className={styles.errorDismiss}
                  onClick={() => setLibraryError(null)}
                  aria-label="Dismiss error"
                >
                  <FiX aria-hidden="true" />
                </button>
              </div>
            )}

            {savedFiles.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyArt} aria-hidden="true">
                  <span className={styles.emptyBookGhost} />
                  <span className={styles.emptyBookIcon}>
                    <FiBookOpen />
                  </span>
                </div>
                <p className={styles.emptyKicker}>Start your collection</p>
                <h2 className={styles.emptyTitle}>No books saved yet</h2>
                <p className={styles.emptyText}>
                  Upload a PDF to read it in the built-in reader, or add books
                  and notes for later. Everything is stored privately in this
                  browser.
                </p>
                <button
                  type="button"
                  className={styles.btnPrimary}
                  onClick={() => openUpload()}
                  aria-haspopup="dialog"
                  aria-expanded={uploadOpen}
                >
                  <FiUploadCloud aria-hidden="true" />
                  Upload your first book
                </button>
                <p className={styles.emptyHint}>
                  PDF, EPUB, TXT, MD, SVG, PNG, JPG, ZIP · up to{" "}
                  {formatBytes(MAX_LOCAL_FILE_BYTES)} each
                </p>
              </div>
            ) : (
              <>
                <div className={styles.resultsHead}>
                  <h2 className={styles.resultsTitle}>{activeFolderLabel}</h2>
                  <p className={styles.resultsCount} role="status">
                    {visibleFiles.length === savedFiles.length
                      ? `${visibleFiles.length} ${
                          visibleFiles.length === 1 ? "book" : "books"
                        }`
                      : `${visibleFiles.length} of ${savedFiles.length} books`}
                  </p>
                </div>

                {visibleFiles.length === 0 ? (
                  query.trim() ? (
                    <div className={styles.emptyState}>
                      <span className={styles.emptyIcon} aria-hidden="true">
                        <FiSearch />
                      </span>
                      <h2 className={styles.emptyTitle}>No matches found</h2>
                      <p className={styles.emptyText}>
                        No books match “{query.trim()}”
                        {activeFolderLabel !== "All books"
                          ? ` in ${activeFolderLabel}`
                          : ""}
                        . Try a different word or clear your filters.
                      </p>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={clearFilters}
                      >
                        Clear search &amp; filters
                      </button>
                    </div>
                  ) : activeFolder === "unfiled" ? (
                    <div className={styles.emptyState}>
                      <span className={styles.emptyIcon} aria-hidden="true">
                        <FiCheckCircle />
                      </span>
                      <h2 className={styles.emptyTitle}>Everything is filed</h2>
                      <p className={styles.emptyText}>
                        All your books live inside folders — nothing is left
                        unfiled.
                      </p>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={() => setFolderFilter("all")}
                      >
                        View all books
                      </button>
                    </div>
                  ) : (
                    <div className={styles.emptyState}>
                      <span className={styles.emptyIcon} aria-hidden="true">
                        <FiFolder />
                      </span>
                      <h2 className={styles.emptyTitle}>
                        “{activeFolderLabel}” is empty
                      </h2>
                      <p className={styles.emptyText}>
                        Upload a book to add it to this folder, or pick another
                        folder from the list to keep browsing.
                      </p>
                      <button
                        type="button"
                        className={styles.btnPrimary}
                        onClick={() => openUpload(activeFolder)}
                        aria-haspopup="dialog"
                        aria-expanded={uploadOpen}
                      >
                        <FiUploadCloud aria-hidden="true" />
                        Upload to {activeFolderLabel}
                      </button>
                    </div>
                  )
                ) : (
                  <div
                    className={`${styles.grid}${
                      view === "list" ? ` ${styles.gridList}` : ""
                    }`}
                  >
                    {visibleFiles.map((file) => (
                      <BookCard
                        key={file.id}
                        file={file}
                        folderName={folderNameFor(file)}
                        view={view}
                        onRead={setReaderFile}
                        onDelete={handleDeleteFile}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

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
          initialFolderId={uploadFolderId}
          onLibraryChange={handleLibraryChange}
          onClose={closeUpload}
        />
      )}
    </div>
  );
}
