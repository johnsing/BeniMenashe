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
  FiLock,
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
  'w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent-strong)] focus:ring-4 focus:ring-[var(--accent-soft)]';

const labelClass =
  'mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--muted)]';

const cardClass =
  'rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm';

const primaryButtonClass =
  'inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] font-bold text-[#141414] shadow-sm transition hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-50';

const secondaryButtonClass =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] font-bold text-[var(--fg)] transition hover:border-[var(--accent-strong)] hover:bg-[var(--accent-soft)]';

const MAX_FOLDER_NAME_LENGTH = 40;

function storageErrorMessage(error: unknown): string {
  if (isStorageQuotaError(error)) {
    return 'Browser storage is full. Delete a saved file or choose a smaller file and try again.';
  }
  return 'Could not update local storage in this browser.';
}

function StepBadge({ step }: { step: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[11px] font-black tracking-wide text-[var(--accent-strong)]"
    >
      {step}
    </span>
  );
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
  const queuedBytes = files.reduce((sum, item) => sum + item.sizeBytes, 0);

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
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 text-start sm:px-6 lg:pb-20 lg:pt-8">
        {/* Hero */}
        <header
          className="relative isolate overflow-hidden rounded-[28px] border border-[var(--border)] p-5 sm:p-8 lg:p-10"
          style={{
            background:
              'radial-gradient(circle at 100% 0%, var(--accent-soft), transparent 55%), radial-gradient(circle at 0% 100%, color-mix(in srgb, var(--accent) 8%, transparent), transparent 50%), linear-gradient(155deg, var(--surface), var(--bg))',
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -end-16 -top-20 h-56 w-56 rounded-full"
            style={{
              border:
                '1px solid color-mix(in srgb, var(--accent) 24%, transparent)',
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -start-10 h-48 w-48 rounded-full border border-[var(--border)] opacity-60"
          />

          <div className="relative flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/library"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] transition hover:text-[var(--fg)]"
              >
                <FiArrowLeft aria-hidden="true" className="dir-icon h-3.5 w-3.5" />
                Back to Library
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-[11px] font-bold text-[var(--fg)]">
                <FiLock
                  aria-hidden="true"
                  className="h-3 w-3 text-[var(--accent-strong)]"
                />
                Private to this browser
              </span>
            </div>

            <div className="max-w-2xl">
              <p className="mb-2 text-start! text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--accent-strong)]">
                Local Library
              </p>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
                Upload to Library
              </h1>
              <p className="mt-2 max-w-xl text-start! text-sm leading-relaxed text-[var(--muted)]">
                Add PDFs, books, or notes and read them right here. Everything is
                stored privately in this browser with localStorage — no server
                upload.
              </p>
            </div>

            <dl className="grid grid-cols-3 gap-2 sm:max-w-lg sm:gap-3">
              {[
                { label: 'Saved files', value: savedFiles.length },
                { label: 'Folders', value: folders.length },
                {
                  label: 'Max file size',
                  value: formatBytes(MAX_LOCAL_FILE_BYTES),
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2.5 sm:px-3"
                >
                  <dt className="text-[10px] font-bold uppercase leading-tight tracking-wider text-[var(--muted)]">
                    {stat.label}
                  </dt>
                  <dd className="mt-1 truncate text-lg font-black">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </header>

        <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
          {/* Upload Form */}
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            {/* Files */}
            <section className={`${cardClass} p-4 sm:p-6`}>
              <div className="mb-4 flex items-start gap-3">
                <StepBadge step="01" />
                <div className="min-w-0">
                  <h2 className="text-base font-bold">Choose files</h2>
                  <p className="mt-0.5 text-start! text-xs text-[var(--muted)]">
                    Drop files here or browse from your device.
                  </p>
                </div>
              </div>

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
                className={`group cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-8 ${
                  isDragging
                    ? 'border-[var(--accent-strong)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent-strong)] hover:bg-[var(--surface-hover)]'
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
                <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-strong)] transition group-hover:scale-105">
                  <FiUploadCloud className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="text-center! text-sm font-semibold sm:text-base">
                  {isDragging
                    ? 'Drop files to add them'
                    : 'Click to browse or drag & drop files'}
                </p>
                <p className="mt-1 text-center! text-xs text-[var(--muted)]">
                  PDF, EPUB, TXT, MD, SVG, PNG, JPG, ZIP · up to{' '}
                  {formatBytes(MAX_LOCAL_FILE_BYTES)} each
                </p>
                <p className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--surface-hover)] px-2.5 py-1 text-center! text-[11px] font-medium text-[var(--muted)]">
                  <FiBookOpen className="h-3 w-3" aria-hidden="true" />
                  PDFs open in the built-in reader
                </p>
              </div>

              {fileError && (
                <p
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-start! text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  <FiAlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{fileError}</span>
                </p>
              )}

              {files.length > 0 && (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-start! text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                      Queued Files ({files.length})
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setFiles([]);
                        setFileError(null);
                      }}
                      className="text-xs font-semibold text-[var(--muted)] transition hover:text-rose-500"
                    >
                      Clear all
                    </button>
                  </div>
                  <ul className="space-y-2">
                    {files.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[var(--accent-soft)] text-[10px] font-black tracking-wide text-[var(--accent-strong)]">
                            {item.ext}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-start! text-sm font-semibold">
                              {item.name}
                            </p>
                            <p className="text-start! text-xs text-[var(--muted)]">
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
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* Folder */}
            <section className={`${cardClass} p-4 sm:p-6`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <StepBadge step="02" />
                  <div className="min-w-0">
                    <h2 className="text-base font-bold">Folder</h2>
                    <p className="mt-0.5 text-start! text-xs text-[var(--muted)]">
                      Uploads go to Library unless you create and choose a
                      folder.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowNewFolder((prev) => !prev);
                    setFolderError(null);
                  }}
                  aria-expanded={showNewFolder}
                  className={`${secondaryButtonClass} shrink-0 px-3 py-2 text-xs`}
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
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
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
                    className={`${primaryButtonClass} px-4 py-2.5 text-sm`}
                  >
                    <FiFolderPlus className="h-4 w-4" aria-hidden="true" />
                    Create
                  </button>
                </div>
              )}

              {folderError && (
                <p
                  role="alert"
                  className="mt-2 text-start! text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  {folderError}
                </p>
              )}

              <div
                className="mt-4 flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Upload folder"
              >
                <button
                  type="button"
                  aria-pressed={!activeFolder}
                  onClick={() => setSelectedFolderId(null)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    !activeFolder
                      ? 'border-[var(--accent-strong)] bg-[var(--accent-soft)] text-[var(--fg)]'
                      : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--accent-strong)] hover:text-[var(--fg)]'
                  }`}
                >
                  <FiFolder
                    className={`h-3.5 w-3.5 ${
                      !activeFolder ? 'text-[var(--accent-strong)]' : ''
                    }`}
                    aria-hidden="true"
                  />
                  Library
                </button>

                {folders.map((folder) => {
                  const selected = selectedFolderId === folder.id;
                  return (
                    <span
                      key={folder.id}
                      className={`inline-flex items-center overflow-hidden rounded-full border text-xs font-semibold transition ${
                        selected
                          ? 'border-[var(--accent-strong)] bg-[var(--accent-soft)] text-[var(--fg)]'
                          : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--accent-strong)]'
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSelectedFolderId(folder.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 hover:text-[var(--fg)]"
                      >
                        <FiFolder
                          className={`h-3.5 w-3.5 ${
                            selected ? 'text-[var(--accent-strong)]' : ''
                          }`}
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
            </section>

            {/* Metadata */}
            <section className={`${cardClass} p-4 sm:p-6`}>
              <div className="mb-4 flex items-start gap-3">
                <StepBadge step="03" />
                <div className="min-w-0">
                  <h2 className="text-base font-bold">Book details</h2>
                  <p className="mt-0.5 text-start! text-xs text-[var(--muted)]">
                    Optional — shown alongside the saved file.
                  </p>
                </div>
              </div>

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
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2 transition focus-within:border-[var(--accent-strong)] focus-within:ring-4 focus-within:ring-[var(--accent-soft)]">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--fg)]"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="rounded-full text-[var(--muted)] transition hover:text-rose-500"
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
                      className="min-w-[8rem] flex-1 bg-transparent px-2 py-1 text-sm text-[var(--fg)] outline-none placeholder:text-[var(--muted)]"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Save */}
            <section className={`${cardClass} p-4 sm:p-5`}>
              {uploading && (
                <div className="mb-4 space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span>Saving files in this browser...</span>
                    <span>{Math.min(progress, 100)}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-hover)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                      style={{ width: `${Math.min(progress, 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {status && (
                <div
                  role={status.type === 'error' ? 'alert' : 'status'}
                  className={`mb-4 flex items-start gap-2 rounded-xl border px-3.5 py-3 text-sm font-medium ${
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

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-start! text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    Destination
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-start! text-sm">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <FiFolder
                        aria-hidden="true"
                        className="h-4 w-4 text-[var(--accent-strong)]"
                      />
                      {activeFolderName}
                    </span>
                    {files.length > 0 && (
                      <span className="text-xs text-[var(--muted)]">
                        · {files.length}{' '}
                        {files.length === 1 ? 'file' : 'files'} ·{' '}
                        {formatBytes(queuedBytes)}
                      </span>
                    )}
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={files.length === 0 || uploading}
                  className={`${primaryButtonClass} w-full px-5 py-3 text-sm sm:w-auto`}
                >
                  {uploading ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="h-4 w-4 animate-spin rounded-full border-2 border-[#141414]/30 border-t-[#141414]"
                      />
                      Saving...
                    </>
                  ) : (
                    <>
                      <FiSave className="h-4 w-4" aria-hidden="true" />
                      {files.length > 0
                        ? `Save ${files.length} File${files.length === 1 ? '' : 's'}`
                        : 'Save Files to Library'}
                    </>
                  )}
                </button>
              </div>
            </section>
          </form>

          {/* Saved Library */}
          <aside className="lg:sticky lg:top-20">
            <section
              aria-labelledby="book-saved-title"
              className={`${cardClass} overflow-hidden`}
            >
              <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-4 sm:px-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-strong)]">
                  <FiHardDrive aria-hidden="true" className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 id="book-saved-title" className="text-sm font-bold">
                    Saved in this browser
                  </h2>
                  <p className="mt-0.5 text-start! text-xs text-[var(--muted)]">
                    localStorage · {savedFiles.length}{' '}
                    {savedFiles.length === 1 ? 'file' : 'files'}
                  </p>
                </div>
                <span className="rounded-full bg-[var(--surface-hover)] px-2.5 py-1 text-xs font-bold">
                  {savedFiles.length}
                </span>
              </div>

              {libraryError && (
                <p
                  role="alert"
                  className="mx-4 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-start! text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  {libraryError}
                </p>
              )}

              {library === null ? (
                <div className="p-5 text-sm text-[var(--muted)]">
                  Loading saved library...
                </div>
              ) : savedFiles.length === 0 ? (
                <div className="p-4 sm:p-5">
                  <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg)] px-4 py-8 text-center">
                    <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-strong)]">
                      <FiFileText aria-hidden="true" className="h-6 w-6" />
                    </span>
                    <p className="mt-3 text-center! text-sm font-semibold">
                      No saved files yet
                    </p>
                    <p className="mx-auto mt-1 max-w-[15rem] text-center! text-xs leading-relaxed text-[var(--muted)]">
                      Upload a PDF to read it here, or save other files for
                      later.
                    </p>
                  </div>
                </div>
              ) : (
                <ul className="max-h-[32rem] divide-y divide-[var(--border)] overflow-y-auto">
                  {savedFiles.map((file) => {
                    const label = file.title || file.name;
                    const pdf = isPdfFile(file);
                    return (
                      <li key={file.id} className="p-4">
                        <div className="flex items-start gap-3">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[10px] font-black tracking-wide text-[var(--accent-strong)]">
                            {file.ext}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p
                              className="truncate text-start! text-sm font-bold"
                              title={label}
                            >
                              {label}
                            </p>
                            <p
                              className="mt-0.5 truncate text-start! text-xs text-[var(--muted)]"
                              title={file.name}
                            >
                              {file.name} · {formatBytes(file.size)}
                            </p>
                            <div className="mt-2">
                              <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--muted)]">
                                <FiFolder
                                  className="h-3 w-3 shrink-0"
                                  aria-hidden="true"
                                />
                                <span className="truncate">
                                  {folderNameFor(file)}
                                </span>
                              </span>
                            </div>
                            {file.description && (
                              <p className="mt-2 line-clamp-2 text-start! text-xs leading-relaxed text-[var(--muted)]">
                                {file.description}
                              </p>
                            )}
                            {file.tags.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1">
                                {file.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg)]"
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

                        <div className="mt-3 flex gap-2">
                          {pdf && (
                            <button
                              type="button"
                              onClick={() => setReaderFile(file)}
                              className={`${primaryButtonClass} flex-1 px-3 py-2 text-xs`}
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
                            className={`${secondaryButtonClass} flex-1 px-3 py-2 text-xs`}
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
