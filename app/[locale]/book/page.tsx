'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FiAlertCircle,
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
import styles from './page.module.css';

interface QueuedFile {
  id: string;
  file: File;
  name: string;
  size: string;
  sizeBytes: number;
  ext: string;
  mime: string;
}

const MAX_FOLDER_NAME_LENGTH = 40;

function storageErrorMessage(error: unknown): string {
  if (isStorageQuotaError(error)) {
    return 'Browser storage is full. Delete a saved file or choose a smaller file and try again.';
  }
  return 'Could not update local storage in this browser.';
}

function StepBadge({ step }: { step: string }) {
  return (
    <span aria-hidden="true" className={styles.stepBadge}>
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
          {/* Upload Form */}
          <form onSubmit={handleSubmit} className={styles.form}>
            {/* Files */}
            <section className={`${styles.card} ${styles.cardPad}`}>
              <div className={styles.sectionHead}>
                <StepBadge step="01" />
                <div className={styles.sectionHeadText}>
                  <h2 className={styles.sectionTitle}>Choose files</h2>
                  <p className={styles.sectionDesc}>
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
                className={`${styles.dropZone}${
                  isDragging ? ` ${styles.dropZoneDragging}` : ''
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.epub,.txt,.md,.png,.jpg,.jpeg,.svg,.zip"
                  className={styles.fileInput}
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
                <div className={styles.uploadIconWrap}>
                  <FiUploadCloud aria-hidden="true" />
                </div>
                <p className={styles.dropTitle}>
                  {isDragging
                    ? 'Drop files to add them'
                    : 'Click to browse or drag & drop files'}
                </p>
                <p className={styles.dropHint}>
                  PDF, EPUB, TXT, MD, SVG, PNG, JPG, ZIP · up to{' '}
                  {formatBytes(MAX_LOCAL_FILE_BYTES)} each
                </p>
                <p className={styles.dropReaderBadge}>
                  <FiBookOpen aria-hidden="true" />
                  PDFs open in the built-in reader
                </p>
              </div>

              {fileError && (
                <p role="alert" className={styles.fileError}>
                  <FiAlertCircle aria-hidden="true" />
                  <span>{fileError}</span>
                </p>
              )}

              {files.length > 0 && (
                <div className={styles.queuedWrap}>
                  <div className={styles.queuedHead}>
                    <p className={styles.queuedTitle}>
                      Queued Files ({files.length})
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setFiles([]);
                        setFileError(null);
                      }}
                      className={styles.clearButton}
                    >
                      Clear all
                    </button>
                  </div>
                  <ul className={styles.queuedList}>
                    {files.map((item) => (
                      <li key={item.id} className={styles.queuedItem}>
                        <div className={styles.queuedMain}>
                          <span className={styles.fileExtBadgeSmall}>
                            {item.ext}
                          </span>
                          <div className={styles.queuedText}>
                            <p className={styles.queuedName}>{item.name}</p>
                            <p className={styles.queuedSize}>{item.size}</p>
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
                          className={styles.iconButton}
                          aria-label={`Remove ${item.name}`}
                        >
                          <FiX aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* Folder */}
            <section className={`${styles.card} ${styles.cardPad}`}>
              <div className={styles.folderHead}>
                <div className={styles.folderHeadMain}>
                  <StepBadge step="02" />
                  <div className={styles.sectionHeadText}>
                    <h2 className={styles.sectionTitle}>Folder</h2>
                    <p className={styles.sectionDesc}>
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
                  className={`${styles.secondaryButton} ${styles.newFolderToggle}`}
                >
                  {showNewFolder ? (
                    <FiX aria-hidden="true" />
                  ) : (
                    <FiFolderPlus aria-hidden="true" />
                  )}
                  {showNewFolder ? 'Cancel' : 'Create New Folder'}
                </button>
              </div>

              {showNewFolder && (
                <div className={styles.newFolderRow}>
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
                    className={`${styles.input} ${styles.newFolderInput}`}
                  />
                  <button
                    type="button"
                    onClick={handleAddFolder}
                    disabled={!newFolderName.trim()}
                    className={`${styles.primaryButton} ${styles.folderCreateButton}`}
                  >
                    <FiFolderPlus aria-hidden="true" />
                    Create
                  </button>
                </div>
              )}

              {folderError && (
                <p role="alert" className={styles.folderError}>
                  {folderError}
                </p>
              )}

              <div
                className={styles.folderChips}
                role="group"
                aria-label="Upload folder"
              >
                <button
                  type="button"
                  aria-pressed={!activeFolder}
                  onClick={() => setSelectedFolderId(null)}
                  className={`${styles.folderChip}${
                    !activeFolder ? ` ${styles.folderChipActive}` : ''
                  }`}
                >
                  <FiFolder aria-hidden="true" />
                  Library
                </button>

                {folders.map((folder) => {
                  const selected = selectedFolderId === folder.id;
                  return (
                    <span
                      key={folder.id}
                      className={`${styles.folderGroup}${
                        selected ? ` ${styles.folderGroupActive}` : ''
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSelectedFolderId(folder.id)}
                        className={styles.folderSelectButton}
                      >
                        <FiFolder aria-hidden="true" />
                        {folder.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteFolder(folder)}
                        aria-label={`Delete folder ${folder.name}`}
                        title={`Delete folder ${folder.name}`}
                        className={styles.folderDeleteButton}
                      >
                        <FiX aria-hidden="true" />
                      </button>
                    </span>
                  );
                })}
              </div>
            </section>

            {/* Metadata */}
            <section className={`${styles.card} ${styles.cardPad}`}>
              <div className={styles.sectionHead}>
                <StepBadge step="03" />
                <div className={styles.sectionHeadText}>
                  <h2 className={styles.sectionTitle}>Book details</h2>
                  <p className={styles.sectionDesc}>
                    Optional — shown alongside the saved file.
                  </p>
                </div>
              </div>

              <div className={styles.metaGrid}>
                <div className={styles.fieldFull}>
                  <label htmlFor="book-title" className={styles.label}>
                    Title / Book Name
                  </label>
                  <input
                    id="book-title"
                    type="text"
                    placeholder="e.g. Sefer Bereishit"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className={styles.input}
                  />
                </div>

                <div className={styles.fieldFull}>
                  <label htmlFor="book-description" className={styles.label}>
                    Description
                  </label>
                  <textarea
                    id="book-description"
                    rows={3}
                    placeholder="Short note about this upload..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className={`${styles.input} ${styles.textarea}`}
                  />
                </div>

                <div className={styles.fieldFull}>
                  <label htmlFor="book-tags" className={styles.label}>
                    Tags
                  </label>
                  <div className={styles.tagBox}>
                    {tags.map((tag) => (
                      <span key={tag} className={styles.tagPill}>
                        #{tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className={styles.tagRemove}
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
                      className={styles.tagInput}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Save */}
            <section className={`${styles.card} ${styles.saveSection}`}>
              {uploading && (
                <div className={styles.progressWrap}>
                  <div className={styles.progressHead}>
                    <span>Saving files in this browser...</span>
                    <span>{Math.min(progress, 100)}%</span>
                  </div>
                  <div className={styles.progressTrack}>
                    <div
                      className={styles.progressBar}
                      style={{ width: `${Math.min(progress, 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {status && (
                <div
                  role={status.type === 'error' ? 'alert' : 'status'}
                  className={`${styles.alertBanner} ${
                    status.type === 'success'
                      ? styles.alertSuccess
                      : styles.alertError
                  }`}
                >
                  {status.type === 'success' ? (
                    <FiCheckCircle aria-hidden="true" />
                  ) : (
                    <FiAlertCircle aria-hidden="true" />
                  )}
                  <span>{status.message}</span>
                </div>
              )}

              <div className={styles.saveFooter}>
                <div className={styles.destinationBlock}>
                  <p className={styles.destinationLabel}>Destination</p>
                  <p className={styles.destinationRow}>
                    <span className={styles.destinationName}>
                      <FiFolder aria-hidden="true" />
                      {activeFolderName}
                    </span>
                    {files.length > 0 && (
                      <span className={styles.destinationMeta}>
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
                  className={`${styles.primaryButton} ${styles.submitButton}`}
                >
                  {uploading ? (
                    <>
                      <span aria-hidden="true" className={styles.spinner} />
                      Saving...
                    </>
                  ) : (
                    <>
                      <FiSave aria-hidden="true" />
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
                      Upload a PDF to read it here, or save other files for
                      later.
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
    </div>
  );
}
