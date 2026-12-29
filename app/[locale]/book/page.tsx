'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FiAlertCircle,
  FiArrowLeft,
  FiBookOpen,
  FiCheckCircle,
  FiDownload,
  FiFileText,
  FiFolder,
  FiFolderPlus,
  FiHardDrive,
  FiSave,
  FiTrash2,
  FiUploadCloud,
  FiX,
} from 'react-icons/fi';
import { Link } from '@/i18n/navigation';
import PdfReader from '@/components/Book/PdfReader';
import {
  MAX_LOCAL_FILE_BYTES,
  type BookFile,
  type BookFolder,
  type BookLibrary,
  createRecordId,
  fileBaseName,
  fileExtension,
  formatBytes,
  isPdfFile,
  isStorageQuotaError,
  readBookLibrary,
  readFileAsDataUrl,
  resolveMimeType,
  writeBookLibrary,
} from '@/lib/bookLibrary';

interface QueuedFile {
  id: string;
  file: File;
  name: string;
  size: string;
  sizeBytes: number;
  ext: string;
  mime: string;
}

const inputClass =
  'w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] outline-none transition placeholder:text-[var(--muted)] focus:border-indigo-500';

const labelClass = 'mb-1.5 block text-sm font-medium';

const MAX_FOLDER_NAME_LENGTH = 40;

function storageErrorMessage(error: unknown): string {
  if (isStorageQuotaError(error)) {
    return 'Browser storage is full. Delete a saved file or choose a smaller file and try again.';
  }
  return 'Could not update local storage in this browser.';
}

export default function UploadPage() {
  const [library, setLibrary] = useState<BookLibrary | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [folderError, setFolderError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(['reading', 'library']);

  const [files, setFiles] = useState<QueuedFile[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [readerFile, setReaderFile] = useState<BookFile | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // localStorage is only available after mount; loading here avoids SSR
    // hydration mismatches between the server HTML and the saved library.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLibrary(readBookLibrary());
  }, []);

  const folders = library?.folders ?? [];
  const savedFiles = library?.files ?? [];
  const activeFolder = selectedFolderId
    ? (folders.find((folder) => folder.id === selectedFolderId) ?? null)
    : null;
  const activeFolderName = activeFolder?.name ?? 'Library';

  const closeReader = useCallback(() => setReaderFile(null), []);

  const folderNameFor = (file: BookFile) =>
    file.folderId
      ? (folders.find((folder) => folder.id === file.folderId)?.name ??
        'Library')
      : 'Library';

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const added: QueuedFile[] = [];
    const tooLarge: string[] = [];

    Array.from(fileList).forEach((file) => {
      if (file.size > MAX_LOCAL_FILE_BYTES) {
        tooLarge.push(file.name);
        return;
      }

      added.push({
        id: createRecordId('queued'),
        file,
        name: file.name,
        size: formatBytes(file.size),
        sizeBytes: file.size,
        ext: fileExtension(file.name),
        mime: resolveMimeType(file),
      });
    });

    if (added.length > 0) {
      setFiles((prev) => [...prev, ...added]);
      setStatus(null);
    }

    if (tooLarge.length > 0) {
      setFileError(
        `Too large to store locally (max ${formatBytes(MAX_LOCAL_FILE_BYTES)} each): ${tooLarge.join(', ')}`,
      );
    } else {
      setFileError(null);
    }
  };

  const handleAddFolder = () => {
    const trimmed = newFolderName.trim();
    if (!trimmed) {
      setFolderError('Enter a folder name first.');
      return;
    }

    const current = readBookLibrary();
    const duplicate = current.folders.some(
      (folder) => folder.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (duplicate) {
      setNewFolderName(trimmed);
      setFolderError(`A folder named “${trimmed}” already exists.`);
      return;
    }

    const folder: BookFolder = {
      id: createRecordId('folder'),
      name: trimmed,
      createdAt: Date.now(),
    };

    const next: BookLibrary = {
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
    setSelectedFolderId(folder.id);
    setNewFolderName('');
    setShowNewFolder(false);
    setFolderError(null);
    setStatus(null);
  };

  const handleDeleteFolder = (folder: BookFolder) => {
    const confirmed = window.confirm(
      `Delete folder “${folder.name}”? Files inside it stay in Library.`,
    );
    if (!confirmed) return;

    const current = readBookLibrary();
    const next: BookLibrary = {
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
    if (selectedFolderId === folder.id) setSelectedFolderId(null);
    setLibraryError(null);
  };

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
    setStatus(null);
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      const value = tagInput.trim().toLowerCase();
      if (!tags.includes(value)) setTags((prev) => [...prev, value]);
      setTagInput('');
    }
  };

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((item) => item !== tag));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0 || uploading) return;

    setUploading(true);
    setProgress(0);
    setStatus(null);

    const before = readBookLibrary();
    const folderId =
      activeFolder && before.folders.some((folder) => folder.id === activeFolder.id)
        ? activeFolder.id
        : null;
    const destination =
      folderId && activeFolder ? activeFolder.name : 'Library';

    try {
      const created: BookFile[] = [];

      for (let index = 0; index < files.length; index += 1) {
        const item = files[index];
        const dataUrl = await readFileAsDataUrl(item.file);

        created.push({
          id: createRecordId('file'),
          folderId,
          title:
            files.length === 1 && title.trim()
              ? title.trim()
              : fileBaseName(item.name),
          description: description.trim(),
          tags: [...tags],
          name: item.name,
          ext: item.ext,
          mime: item.mime,
          size: item.sizeBytes,
          dataUrl,
          createdAt: Date.now(),
        });

        setProgress(Math.round(((index + 1) / files.length) * 100));
      }

      const next: BookLibrary = {
        folders: before.folders,
        files: [...created, ...before.files],
      };
      writeBookLibrary(next);

      setLibrary(next);
      setFiles([]);
      setFileError(null);
      setTitle('');
      setDescription('');
      setTags(['reading', 'library']);
      setTagInput('');
      setStatus({
        type: 'success',
        message: `Saved ${created.length} ${created.length === 1 ? 'file' : 'files'} to ${destination} in this browser.`,
      });
    } catch (error) {
      setStatus({
        type: 'error',
        message: isStorageQuotaError(error)
          ? 'Browser storage is full. Delete a saved file or choose a smaller file and try again.'
          : `Could not save the files: ${
              error instanceof Error ? error.message : 'unknown error'
            }`,
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <Link
              href="/library"
              className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <FiArrowLeft aria-hidden="true" className="dir-icon" />
              Back to Library
            </Link>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
              Local Library
            </p>
            <h1 className="text-3xl font-bold tracking-tight">
              Upload to Library
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[var(--muted)]">
              Add PDFs, books, or notes. Everything is stored privately in this
              browser with localStorage.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--muted)] shadow-sm">
            <FiHardDrive aria-hidden="true" />
            {savedFiles.length} {savedFiles.length === 1 ? 'file' : 'files'} saved
          </div>
        </header>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
          {/* Upload Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-6 lg:col-span-2"
          >
            {/* Dropzone */}
            <div
              role="button"
              tabIndex={0}
              aria-label="Choose files to upload"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                addFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition sm:p-8 ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-500/10'
                  : 'border-[var(--border)] bg-[var(--bg)] hover:border-indigo-400'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.epub,.txt,.md,.png,.jpg,.jpeg,.svg,.zip"
                className="hidden"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                <FiUploadCloud className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold">
                Click to browse or drag &amp; drop files
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                PDF, EPUB, TXT, SVG, PNG, ZIP · up to{' '}
                {formatBytes(MAX_LOCAL_FILE_BYTES)} each
              </p>
              <p className="mt-1 text-[11px] text-[var(--muted)]">
                PDF files can be opened in the built-in reader.
              </p>
            </div>

            {fileError && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              >
                <FiAlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{fileError}</span>
              </p>
            )}

            {/* File Queue */}
            {files.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Queued Files ({files.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFiles([]);
                      setFileError(null);
                    }}
                    className="text-xs font-medium text-[var(--muted)] hover:text-rose-500"
                  >
                    Clear all
                  </button>
                </div>
                {files.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="shrink-0 rounded-md bg-indigo-500/15 px-2 py-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                        {item.ext}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {item.name}
                        </p>
                        <p className="text-xs text-[var(--muted)]">
                          {item.size}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFiles((prev) =>
                          prev.filter((file) => file.id !== item.id),
                        );
                        setFileError(null);
                      }}
                      className="shrink-0 rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-rose-500/10 hover:text-rose-500"
                      aria-label={`Remove ${item.name}`}
                    >
                      <FiX className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Folder */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Folder</p>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    Uploads go to Library unless you create and choose a folder.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowNewFolder((prev) => !prev);
                    setFolderError(null);
                  }}
                  aria-expanded={showNewFolder}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-indigo-600 transition hover:border-indigo-400 dark:text-indigo-400"
                >
                  {showNewFolder ? (
                    <FiX className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <FiFolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {showNewFolder ? 'Cancel' : 'Create New Folder'}
                </button>
              </div>

              {showNewFolder && (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    placeholder="New folder name..."
                    aria-label="New folder name"
                    maxLength={MAX_FOLDER_NAME_LENGTH}
                    value={newFolderName}
                    autoFocus
                    onChange={(e) => {
                      setNewFolderName(e.target.value);
                      setFolderError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddFolder();
                      } else if (e.key === 'Escape') {
                        setShowNewFolder(false);
                        setNewFolderName('');
                        setFolderError(null);
                      }
                    }}
                    className={`${inputClass} flex-1`}
                  />
                  <button
                    type="button"
                    onClick={handleAddFolder}
                    disabled={!newFolderName.trim()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FiFolderPlus className="h-4 w-4" aria-hidden="true" />
                    Create
                  </button>
                </div>
              )}

              {folderError && (
                <p
                  role="alert"
                  className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  {folderError}
                </p>
              )}

              {folders.length > 0 && (
                <div
                  className="mt-3 flex flex-wrap items-center gap-2"
                  role="group"
                  aria-label="Upload folder"
                >
                  <button
                    type="button"
                    aria-pressed={!activeFolder}
                    onClick={() => setSelectedFolderId(null)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      !activeFolder
                        ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-indigo-400'
                    }`}
                  >
                    <FiFolder className="h-3.5 w-3.5" aria-hidden="true" />
                    Library
                  </button>

                  {folders.map((folder) => {
                    const selected = selectedFolderId === folder.id;
                    return (
                      <span
                        key={folder.id}
                        className={`inline-flex items-center overflow-hidden rounded-full border text-xs font-medium transition ${
                          selected
                            ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setSelectedFolderId(folder.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 hover:text-indigo-600 dark:hover:text-indigo-300"
                        >
                          <FiFolder
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          {folder.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFolder(folder)}
                          aria-label={`Delete folder ${folder.name}`}
                          title={`Delete folder ${folder.name}`}
                          className="border-s border-[var(--border)] px-2 py-1.5 hover:bg-rose-500/10 hover:text-rose-500"
                        >
                          <FiX className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Metadata */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="book-title" className={labelClass}>
                  Title / Book Name
                </label>
                <input
                  id="book-title"
                  type="text"
                  placeholder="e.g. Sefer Bereishit"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="book-description" className={labelClass}>
                  Description
                </label>
                <textarea
                  id="book-description"
                  rows={3}
                  placeholder="Short note about this upload..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={`${inputClass} resize-y`}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="book-tags" className={labelClass}>
                  Tags
                </label>
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-300"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="rounded-full hover:text-rose-500"
                        aria-label={`Remove tag ${tag}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <input
                    id="book-tags"
                    type="text"
                    placeholder="Type tag & press Enter"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    className="min-w-[8rem] flex-1 bg-transparent px-2 py-1 text-sm outline-none placeholder:text-[var(--muted)]"
                  />
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            {uploading && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span>Saving files in this browser...</span>
                  <span>{Math.min(progress, 100)}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-hover)]">
                  <div
                    className="h-full bg-indigo-600 transition-all duration-200"
                    style={{ width: `${Math.min(progress, 100)}%` }}
                  />
                </div>
              </div>
            )}

            {status && (
              <div
                role={status.type === 'error' ? 'alert' : 'status'}
                className={`flex items-start gap-2 rounded-xl border px-3.5 py-3 text-sm font-medium ${
                  status.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                    : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
                }`}
              >
                {status.type === 'success' ? (
                  <FiCheckCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <FiAlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{status.message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={files.length === 0 || uploading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                  />
                  Saving...
                </>
              ) : (
                <>
                  <FiSave className="h-4 w-4" aria-hidden="true" />
                  {files.length > 0
                    ? `Save ${files.length} File${files.length === 1 ? '' : 's'} to Library`
                    : 'Save Files to Library'}
                </>
              )}
            </button>
          </form>

          {/* Sidebar */}
          <aside className="space-y-6">
            <section aria-labelledby="book-saved-title">
              <div className="mb-3">
                <h2
                  id="book-saved-title"
                  className="text-sm font-semibold uppercase tracking-wider text-[var(--muted)]"
                >
                  Saved in this browser
                </h2>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  localStorage · {savedFiles.length}{' '}
                  {savedFiles.length === 1 ? 'file' : 'files'}
                </p>
              </div>

              {libraryError && (
                <p
                  role="alert"
                  className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  {libraryError}
                </p>
              )}

              {library === null ? (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-[var(--muted)]">
                  Loading saved library...
                </div>
              ) : savedFiles.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-5 text-center">
                  <FiFileText
                    className="mx-auto h-7 w-7 text-[var(--muted)]"
                    aria-hidden="true"
                  />
                  <p className="mt-2 text-sm font-medium">
                    No saved files yet
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Upload a PDF to read it here, or save other files for later.
                  </p>
                </div>
              ) : (
                <ul className="max-h-[34rem] space-y-3 overflow-y-auto pe-1">
                  {savedFiles.map((file) => {
                    const label = file.title || file.name;
                    return (
                      <li
                        key={file.id}
                        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-sm"
                      >
                        <div className="flex items-start gap-3">
                          <span className="shrink-0 rounded-md bg-indigo-500/15 px-2 py-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                            {file.ext}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p
                              className="truncate text-sm font-semibold"
                              title={label}
                            >
                              {label}
                            </p>
                            <p
                              className="truncate text-xs text-[var(--muted)]"
                              title={file.name}
                            >
                              {file.name} · {formatBytes(file.size)}
                            </p>
                            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[var(--muted)]">
                              <span className="inline-flex items-center gap-1">
                                <FiFolder
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                {folderNameFor(file)}
                              </span>
                            </p>
                            {file.description && (
                              <p className="mt-1.5 line-clamp-2 text-xs text-[var(--muted)]">
                                {file.description}
                              </p>
                            )}
                            {file.tags.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {file.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-medium text-indigo-600 dark:text-indigo-300"
                                  >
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
                            className="shrink-0 rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-rose-500/10 hover:text-rose-500"
                          >
                            <FiTrash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {isPdfFile(file) && (
                            <button
                              type="button"
                              onClick={() => setReaderFile(file)}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                            >
                              <FiBookOpen
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Read PDF
                            </button>
                          )}
                          <a
                            href={file.dataUrl}
                            download={file.name}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] transition hover:border-indigo-400"
                          >
                            <FiDownload
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Download
                          </a>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Live Folder Preview */}
            <section aria-labelledby="book-preview-title">
              <h2
                id="book-preview-title"
                className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]"
              >
                Live Folder Preview
              </h2>
              <div>
                <div className="ms-3.5 h-4 w-20 rounded-t-lg bg-indigo-500" />
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
                  <div className="mb-3.5 grid grid-cols-2 gap-2.5 rounded-xl bg-indigo-500/10 p-3">
                    {[0, 1, 2, 3].map((index) => (
                      <div
                        key={index}
                        className="flex aspect-square items-center justify-center rounded-lg bg-[var(--bg)] text-xs font-bold text-indigo-600 shadow-sm dark:text-indigo-300"
                      >
                        {files[index]?.ext ?? 'FILE'}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold">
                      {title.trim() || activeFolderName}
                    </span>
                    <span className="shrink-0 rounded-full bg-[var(--surface-hover)] px-2 py-0.5 text-xs text-[var(--muted)]">
                      {files.length} {files.length === 1 ? 'file' : 'files'}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--muted)]">
                    {description.trim() || `Saving to ${activeFolderName}`}
                  </p>
                </div>
              </div>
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
    </div>
  );
}
