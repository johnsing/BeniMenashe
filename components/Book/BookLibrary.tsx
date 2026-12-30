"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  FiAlertCircle,
  FiBookOpen,
  FiCheckCircle,
  FiChevronDown,
  FiDownload,
  FiExternalLink,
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
import EpubReader from "./EpubReader";
import UploadModal from "./UploadModal";
import {
  MAX_LOCAL_FILE_BYTES,
  type BookFile,
  type BookFolder,
  type BookLibrary as BookLibraryData,
  createRecordId,
  dataUrlToBlob,
  formatBytes,
  isEpubFile,
  isPdfFile,
  isStorageQuotaError,
  readBookLibrary,
  writeBookLibrary,
} from "@/lib/bookLibrary";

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
  amber: "book-library-palette-amber",
  indigo: "book-library-palette-indigo",
  emerald: "book-library-palette-emerald",
  rose: "book-library-palette-rose",
  teal: "book-library-palette-teal",
  plum: "book-library-palette-plum",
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

function openPdfExternally(file: BookFile): boolean {
  const blob = dataUrlToBlob(file.dataUrl, "application/pdf");
  if (!blob) return false;

  const pdfBlob =
    blob.type === "application/pdf"
      ? blob
      : new Blob([blob], { type: "application/pdf" });
  const url = URL.createObjectURL(pdfBlob);
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

function BookCard({
  file,
  folderName,
  view,
  onRead,
  onOpenPdf,
  onDelete,
}: {
  file: BookFile;
  folderName: string;
  view: ViewMode;
  onRead: (file: BookFile) => void;
  onOpenPdf: (file: BookFile) => void;
  onDelete: (file: BookFile) => void;
}) {
  const label = file.title || file.name;
  const readable = isEpubFile(file);
  const pdf = isPdfFile(file);
  const isImage = IMAGE_EXTENSIONS.has(file.ext.toUpperCase());
  const palette = PALETTE_CLASS[paletteFor(file)];

  const cover = (
    <span className={`book-library-cover ${palette}`}>
      {isImage && (
        <span
          className="book-library-cover-image"
          style={{ backgroundImage: `url(${JSON.stringify(file.dataUrl)})` }}
          aria-hidden="true"
        />
      )}
      <span className="book-library-cover-shade" aria-hidden="true" />
      <span className="book-library-cover-top">
        <span className="book-library-cover-badge">{file.ext}</span>
        {readable && (
          <span className="book-library-cover-hint">
            <FiBookOpen aria-hidden="true" />
            Read
          </span>
        )}
      </span>
      {!isImage && (
        <span className="book-library-cover-center">
          {readable ? (
            <FiBookOpen className="book-library-cover-glyph" aria-hidden="true" />
          ) : (
            <FiFileText className="book-library-cover-glyph" aria-hidden="true" />
          )}
          <span className="book-library-cover-title">{label}</span>
        </span>
      )}
    </span>
  );

  return (
    <article
      className={`book-library-card${view === "list" ? ` book-library-card-list` : ""}`}
    >
      {readable ? (
        <button
          type="button"
          onClick={() => onRead(file)}
          className="book-library-cover-link book-library-cover-button"
          aria-label={`Read ${label} in the EPUB reader`}
        >
          {cover}
        </button>
      ) : (
        <div className="book-library-cover-link">{cover}</div>
      )}

      <div className="book-library-card-body">
        <div className="book-library-card-meta-row">
          <span className="book-library-folder-chip" title={`Folder: ${folderName}`}>
            <FiFolder aria-hidden="true" />
            <span>{folderName}</span>
          </span>
          <span className="book-library-file-size" title={formatBytes(file.size)}>
            {formatBytes(file.size)}
          </span>
        </div>

        <h3 className="book-library-card-title" title={label}>
          {label}
        </h3>

        {file.description && (
          <p className="book-library-card-desc">{file.description}</p>
        )}

        {file.tags.length > 0 && (
          <ul className="book-library-tag-list" aria-label="Tags">
            {file.tags.slice(0, 4).map((tag) => (
              <li key={tag} className="book-library-tag">
                #{tag}
              </li>
            ))}
            {file.tags.length > 4 && (
              <li className="book-library-tag-more">+{file.tags.length - 4}</li>
            )}
          </ul>
        )}

        <div className="book-library-card-actions">
          {readable ? (
            <button
              type="button"
              onClick={() => onRead(file)}
              className="book-library-read-button"
            >
              <FiBookOpen aria-hidden="true" />
              Read EPUB
            </button>
          ) : pdf ? (
            <button
              type="button"
              onClick={() => onOpenPdf(file)}
              className="book-library-read-button"
            >
              <FiExternalLink aria-hidden="true" />
              Open PDF
            </button>
          ) : (
            <a
              href={file.dataUrl}
              download={file.name}
              className="book-library-download-button"
            >
              <FiDownload aria-hidden="true" />
              Download
            </a>
          )}
          {(readable || pdf) && (
            <a
              href={file.dataUrl}
              download={file.name}
              className="book-library-icon-action"
              aria-label={`Download ${label}`}
              title="Download file"
            >
              <FiDownload aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            onClick={() => onDelete(file)}
            className="book-library-icon-action book-library-delete-action"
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

  const epubCount = useMemo(
    () => savedFiles.filter(isEpubFile).length,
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

  const recentEpub = useMemo(() => {
    const epubs = savedFiles
      .filter(isEpubFile)
      .sort((a, b) => b.createdAt - a.createdAt);
    return epubs[0] ?? null;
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
  const handleOpenPdf = useCallback((file: BookFile) => {
    if (!openPdfExternally(file)) {
      setLibraryError(
        "This PDF could not be opened in a new tab. Download it instead.",
      );
      return;
    }
    setLibraryError(null);
  }, []);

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
    <div className="book-library-library" lang="en" dir="ltr">
      <header className="book-library-hero">
        <span className="book-library-hero-mark" lang="he" dir="rtl" aria-hidden="true">
          ספרייה
        </span>

        <div className="book-library-hero-top">
          <span className="book-library-privacy-pill">
            <FiLock aria-hidden="true" />
            Private to this browser
          </span>
          {library && savedFiles.length > 0 && (
            <span className="book-library-hero-meta">
              {savedFiles.length} {savedFiles.length === 1 ? "book" : "books"} ·{" "}
              {formatBytes(totalBytes)} on this device
            </span>
          )}
        </div>

        <div className="book-library-hero-main">
          <div className="book-library-hero-copy">
            <p className="book-library-kicker">Personal Collection</p>
            <h1 className="book-library-title">Book Library</h1>
            <p className="book-library-subtitle">
              Keep your EPUBs, PDFs, sefarim and study notes together in one calm
              place. Open EPUB books in the built-in reader — files stay in this
              browser and never leave your device.
            </p>
            <div className="book-library-hero-actions">
              <button
                type="button"
                onClick={() => openUpload()}
                className="book-library-btn-primary"
                aria-haspopup="dialog"
                aria-expanded={uploadOpen}
              >
                <FiUploadCloud aria-hidden="true" />
                Upload Book
              </button>
              {recentEpub && (
                <button
                  type="button"
                  className="book-library-btn-secondary"
                  onClick={() => setReaderFile(recentEpub)}
                >
                  <FiBookOpen aria-hidden="true" />
                  Continue reading
                </button>
              )}
            </div>
          </div>

          <dl className="book-library-stats" aria-label="Library summary">
            <div className="book-library-stat-tile">
              <dt>Books</dt>
              <dd>{library ? savedFiles.length : "—"}</dd>
            </div>
            <div className="book-library-stat-tile">
              <dt>EPUBs</dt>
              <dd>{library ? epubCount : "—"}</dd>
            </div>
            <div className="book-library-stat-tile">
              <dt>Folders</dt>
              <dd>{library ? folders.length : "—"}</dd>
            </div>
            <div className="book-library-stat-tile">
              <dt>Storage</dt>
              <dd>{storageValue}</dd>
            </div>
          </dl>
        </div>
      </header>

      {library === null ? (
        <div className="book-library-loading-wrap" role="status" aria-live="polite">
          <span className="book-library-sr-only">Loading saved library…</span>
          <div className="book-library-skeleton-grid" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="book-library-skeleton-card">
                <div className="book-library-skeleton-cover" />
                <div className="book-library-skeleton-line" />
                <div
                  className="book-library-skeleton-line book-library-skeleton-line-short"
                />
                <div className="book-library-skeleton-button" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="book-library-workspace">
          <aside className="book-library-sidebar">
            <div className="book-library-folder-panel">
              <div className="book-library-folder-panel-head">
                <h2 className="book-library-folder-panel-title">Folders</h2>
                <button
                  type="button"
                  className="book-library-new-folder-toggle"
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

              <nav className="book-library-folder-list" aria-label="Filter by folder">
                <div
                  className={`book-library-folder-item${
                    activeFolder === "all" ? ` book-library-folder-item-active` : ""
                  }`}
                >
                  <button
                    type="button"
                    className="book-library-folder-select"
                    aria-pressed={activeFolder === "all"}
                    onClick={() => setFolderFilter("all")}
                  >
                    <FiBookOpen aria-hidden="true" />
                    <span className="book-library-folder-name">All books</span>
                    <span className="book-library-folder-count">
                      {savedFiles.length}
                    </span>
                  </button>
                </div>

                <div
                  className={`book-library-folder-item${
                    activeFolder === "unfiled"
                      ? ` book-library-folder-item-active`
                      : ""
                  }`}
                >
                  <button
                    type="button"
                    className="book-library-folder-select"
                    aria-pressed={activeFolder === "unfiled"}
                    onClick={() => setFolderFilter("unfiled")}
                  >
                    <FiInbox aria-hidden="true" />
                    <span className="book-library-folder-name">Unfiled</span>
                    <span className="book-library-folder-count">{unfiledCount}</span>
                  </button>
                </div>

                {folders.map((folder) => {
                  const active = activeFolder === folder.id;
                  return (
                    <div
                      key={folder.id}
                      className={`book-library-folder-item${
                        active ? ` book-library-folder-item-active` : ""
                      }`}
                    >
                      <button
                        type="button"
                        className="book-library-folder-select"
                        aria-pressed={active}
                        onClick={() => setFolderFilter(folder.id)}
                      >
                        <FiFolder aria-hidden="true" />
                        <span className="book-library-folder-name">{folder.name}</span>
                        <span className="book-library-folder-count">
                          {folderCounts.get(folder.id) ?? 0}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="book-library-folder-delete"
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
                  className="book-library-new-folder-form"
                  onSubmit={handleCreateFolder}
                >
                  <input
                    type="text"
                    className="book-library-folder-input"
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
                    className="book-library-folder-add-button"
                    disabled={!newFolderName.trim()}
                  >
                    Add
                  </button>
                </form>
              )}

              {folderError && (
                <p role="alert" className="book-library-folder-error">
                  {folderError}
                </p>
              )}
            </div>

            <p className="book-library-sidebar-note">
              <FiHardDrive aria-hidden="true" />
              Saved in localStorage on this device. Nothing is uploaded to a
              server.
            </p>
          </aside>

          <section className="book-library-main" aria-label="Saved books">
            {savedFiles.length > 0 && (
              <div className="book-library-toolbar">
                <div className="book-library-search-box">
                  <FiSearch className="book-library-search-icon" aria-hidden="true" />
                  <input
                    type="search"
                    className="book-library-search-input"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search titles, tags and folders…"
                    aria-label="Search library"
                  />
                  {query && (
                    <button
                      type="button"
                      className="book-library-search-clear"
                      onClick={() => setQuery("")}
                      aria-label="Clear search"
                    >
                      <FiX aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="book-library-toolbar-controls">
                  <label className="book-library-sort-wrap">
                    <span className="book-library-sr-only">Sort books</span>
                    <select
                      className="book-library-sort-select"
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
                      className="book-library-sort-chevron"
                      aria-hidden="true"
                    />
                  </label>

                  <div
                    className="book-library-view-toggle"
                    role="group"
                    aria-label="Layout"
                  >
                    <button
                      type="button"
                      className="book-library-view-button"
                      aria-pressed={view === "grid"}
                      aria-label="Grid view"
                      title="Grid view"
                      onClick={() => setView("grid")}
                    >
                      <FiGrid aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="book-library-view-button"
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
              <div className="book-library-error-banner" role="alert">
                <FiAlertCircle aria-hidden="true" />
                <span>{libraryError}</span>
                <button
                  type="button"
                  className="book-library-error-dismiss"
                  onClick={() => setLibraryError(null)}
                  aria-label="Dismiss error"
                >
                  <FiX aria-hidden="true" />
                </button>
              </div>
            )}

            {savedFiles.length === 0 ? (
              <div className="book-library-empty-state">
                <div className="book-library-empty-art" aria-hidden="true">
                  <span className="book-library-empty-book-ghost" />
                  <span className="book-library-empty-book-icon">
                    <FiBookOpen />
                  </span>
                </div>
                <p className="book-library-empty-kicker">Start your collection</p>
                <h2 className="book-library-empty-title">No books saved yet</h2>
                <p className="book-library-empty-text">
                  Upload an EPUB to read it in the built-in reader, or add PDFs,
                  books and notes for later. Everything is stored privately in
                  this browser.
                </p>
                <button
                  type="button"
                  className="book-library-btn-primary"
                  onClick={() => openUpload()}
                  aria-haspopup="dialog"
                  aria-expanded={uploadOpen}
                >
                  <FiUploadCloud aria-hidden="true" />
                  Upload your first book
                </button>
                <p className="book-library-empty-hint">
                  PDF, EPUB, TXT, MD, SVG, PNG, JPG, ZIP · up to{" "}
                  {formatBytes(MAX_LOCAL_FILE_BYTES)} each
                </p>
              </div>
            ) : (
              <>
                <div className="book-library-results-head">
                  <h2 className="book-library-results-title">{activeFolderLabel}</h2>
                  <p className="book-library-results-count" role="status">
                    {visibleFiles.length === savedFiles.length
                      ? `${visibleFiles.length} ${
                          visibleFiles.length === 1 ? "book" : "books"
                        }`
                      : `${visibleFiles.length} of ${savedFiles.length} books`}
                  </p>
                </div>

                {visibleFiles.length === 0 ? (
                  query.trim() ? (
                    <div className="book-library-empty-state">
                      <span className="book-library-empty-icon" aria-hidden="true">
                        <FiSearch />
                      </span>
                      <h2 className="book-library-empty-title">No matches found</h2>
                      <p className="book-library-empty-text">
                        No books match “{query.trim()}”
                        {activeFolderLabel !== "All books"
                          ? ` in ${activeFolderLabel}`
                          : ""}
                        . Try a different word or clear your filters.
                      </p>
                      <button
                        type="button"
                        className="book-library-btn-secondary"
                        onClick={clearFilters}
                      >
                        Clear search &amp; filters
                      </button>
                    </div>
                  ) : activeFolder === "unfiled" ? (
                    <div className="book-library-empty-state">
                      <span className="book-library-empty-icon" aria-hidden="true">
                        <FiCheckCircle />
                      </span>
                      <h2 className="book-library-empty-title">Everything is filed</h2>
                      <p className="book-library-empty-text">
                        All your books live inside folders — nothing is left
                        unfiled.
                      </p>
                      <button
                        type="button"
                        className="book-library-btn-secondary"
                        onClick={() => setFolderFilter("all")}
                      >
                        View all books
                      </button>
                    </div>
                  ) : (
                    <div className="book-library-empty-state">
                      <span className="book-library-empty-icon" aria-hidden="true">
                        <FiFolder />
                      </span>
                      <h2 className="book-library-empty-title">
                        “{activeFolderLabel}” is empty
                      </h2>
                      <p className="book-library-empty-text">
                        Upload a book to add it to this folder, or pick another
                        folder from the list to keep browsing.
                      </p>
                      <button
                        type="button"
                        className="book-library-btn-primary"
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
                    className={`book-library-grid${
                      view === "list" ? ` book-library-grid-list` : ""
                    }`}
                  >
                    {visibleFiles.map((file) => (
                      <BookCard
                        key={file.id}
                        file={file}
                        folderName={folderNameFor(file)}
                        view={view}
                        onRead={setReaderFile}
                        onOpenPdf={handleOpenPdf}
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
        <EpubReader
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
