'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  FiAlertCircle,
  FiBookOpen,
  FiCheckCircle,
  FiFolder,
  FiFolderPlus,
  FiSave,
  FiUploadCloud,
  FiX,
} from 'react-icons/fi';
import {
  MAX_LOCAL_FILE_BYTES,
  type BookFile,
  type BookFolder,
  type BookLibrary,
  createRecordId,
  fileBaseName,
  fileExtension,
  formatBytes,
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

interface UploadModalProps {
  folders: BookFolder[];
  initialFolderId?: string | null;
  onLibraryChange: (library: BookLibrary) => void;
  onClose: () => void;
}

const MAX_FOLDER_NAME_LENGTH = 40;

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function storageErrorMessage(error: unknown): string {
  if (isStorageQuotaError(error)) {
    return 'Browser storage is full. Delete a saved file or choose a smaller file and try again.';
  }
  return 'Could not update local storage in this browser.';
}

function StepBadge({ step }: { step: string }) {
  return (
    <span aria-hidden="true" className="book-upload-step-badge">
      {step}
    </span>
  );
}

export default function UploadModal({
  folders,
  initialFolderId = null,
  onLibraryChange,
  onClose,
}: UploadModalProps) {
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(() =>
    initialFolderId && folders.some((folder) => folder.id === initialFolderId)
      ? initialFolderId
      : null,
  );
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

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const activeFolder = selectedFolderId
    ? (folders.find((folder) => folder.id === selectedFolderId) ?? null)
    : null;
  const activeFolderName = activeFolder?.name ?? 'Library';
  const queuedBytes = files.reduce((sum, item) => sum + item.sizeBytes, 0);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (!uploading) {
          event.preventDefault();
          onClose();
        }
        return;
      }

      if (event.key !== 'Tab') return;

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

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, uploading]);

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

    onLibraryChange(next);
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
      setFolderError(storageErrorMessage(error));
      return;
    }

    onLibraryChange(next);
    if (selectedFolderId === folder.id) setSelectedFolderId(null);
    setFolderError(null);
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

      onLibraryChange(next);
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

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="book-upload-overlay"
      data-lenis-prevent
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !uploading) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-upload-dialog-title"
        lang="en"
        dir="ltr"
        className="book-upload-dialog"
      >
        <header className="book-upload-dialog-header">
          <div className="book-upload-header-main">
            <span className="book-upload-header-icon">
              <FiUploadCloud aria-hidden="true" />
            </span>
            <div className="book-upload-header-text">
              <h2 id="book-upload-dialog-title" className="book-upload-dialog-title">
                Upload to Library
              </h2>
              <p className="book-upload-dialog-subtitle">
                Add files and save them privately in this browser.
              </p>
            </div>
          </div>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="book-upload-close-button"
            aria-label="Close upload dialog"
          >
            <FiX aria-hidden="true" />
            Close
          </button>
        </header>

        <form onSubmit={handleSubmit} className="book-upload-form">
          <div className="book-upload-form-body">
            {/* Files */}
            <section className="book-upload-card book-upload-card-pad">
              <div className="book-upload-section-head">
                <StepBadge step="01" />
                <div className="book-upload-section-head-text">
                  <h2 className="book-upload-section-title">Choose files</h2>
                  <p className="book-upload-section-desc">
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
                className={`book-upload-drop-zone${
                  isDragging ? ` book-upload-drop-zone-dragging` : ''
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.epub,.txt,.md,.png,.jpg,.jpeg,.svg,.zip"
                  className="book-upload-file-input"
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
                <div className="book-upload-upload-icon-wrap">
                  <FiUploadCloud aria-hidden="true" />
                </div>
                <p className="book-upload-drop-title">
                  {isDragging
                    ? 'Drop files to add them'
                    : 'Click to browse or drag & drop files'}
                </p>
                <p className="book-upload-drop-hint">
                  PDF, EPUB, TXT, MD, SVG, PNG, JPG, ZIP · up to{' '}
                  {formatBytes(MAX_LOCAL_FILE_BYTES)} each
                </p>
                <p className="book-upload-drop-reader-badge">
                  <FiBookOpen aria-hidden="true" />
                  EPUBs open in the built-in reader
                </p>
              </div>

              {fileError && (
                <p role="alert" className="book-upload-file-error">
                  <FiAlertCircle aria-hidden="true" />
                  <span>{fileError}</span>
                </p>
              )}

              {files.length > 0 && (
                <div className="book-upload-queued-wrap">
                  <div className="book-upload-queued-head">
                    <p className="book-upload-queued-title">
                      Queued Files ({files.length})
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setFiles([]);
                        setFileError(null);
                      }}
                      className="book-upload-clear-button"
                    >
                      Clear all
                    </button>
                  </div>
                  <ul className="book-upload-queued-list">
                    {files.map((item) => (
                      <li key={item.id} className="book-upload-queued-item">
                        <div className="book-upload-queued-main">
                          <span className="book-upload-file-ext-badge-small">
                            {item.ext}
                          </span>
                          <div className="book-upload-queued-text">
                            <p className="book-upload-queued-name">{item.name}</p>
                            <p className="book-upload-queued-size">{item.size}</p>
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
                          className="book-upload-icon-button"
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
            <section className="book-upload-card book-upload-card-pad">
              <div className="book-upload-folder-head">
                <div className="book-upload-folder-head-main">
                  <StepBadge step="02" />
                  <div className="book-upload-section-head-text">
                    <h2 className="book-upload-section-title">Folder</h2>
                    <p className="book-upload-section-desc">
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
                  className="book-upload-secondary-button book-upload-new-folder-toggle"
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
                <div className="book-upload-new-folder-row">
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
                    className="book-upload-input book-upload-new-folder-input"
                  />
                  <button
                    type="button"
                    onClick={handleAddFolder}
                    disabled={!newFolderName.trim()}
                    className="book-upload-primary-button book-upload-folder-create-button"
                  >
                    <FiFolderPlus aria-hidden="true" />
                    Create
                  </button>
                </div>
              )}

              {folderError && (
                <p role="alert" className="book-upload-folder-error">
                  {folderError}
                </p>
              )}

              <div
                className="book-upload-folder-chips"
                role="group"
                aria-label="Upload folder"
              >
                <button
                  type="button"
                  aria-pressed={!activeFolder}
                  onClick={() => setSelectedFolderId(null)}
                  className={`book-upload-folder-chip${
                    !activeFolder ? ` book-upload-folder-chip-active` : ''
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
                      className={`book-upload-folder-group${
                        selected ? ` book-upload-folder-group-active` : ''
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSelectedFolderId(folder.id)}
                        className="book-upload-folder-select-button"
                      >
                        <FiFolder aria-hidden="true" />
                        {folder.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteFolder(folder)}
                        aria-label={`Delete folder ${folder.name}`}
                        title={`Delete folder ${folder.name}`}
                        className="book-upload-folder-delete-button"
                      >
                        <FiX aria-hidden="true" />
                      </button>
                    </span>
                  );
                })}
              </div>
            </section>

            {/* Metadata */}
            <section className="book-upload-card book-upload-card-pad">
              <div className="book-upload-section-head">
                <StepBadge step="03" />
                <div className="book-upload-section-head-text">
                  <h2 className="book-upload-section-title">Book details</h2>
                  <p className="book-upload-section-desc">
                    Optional — shown alongside the saved file.
                  </p>
                </div>
              </div>

              <div className="book-upload-meta-grid">
                <div className="book-upload-field-full">
                  <label htmlFor="book-title" className="book-upload-label">
                    Title / Book Name
                  </label>
                  <input
                    id="book-title"
                    type="text"
                    placeholder="e.g. Sefer Bereishit"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="book-upload-input"
                  />
                </div>

                <div className="book-upload-field-full">
                  <label htmlFor="book-description" className="book-upload-label">
                    Description
                  </label>
                  <textarea
                    id="book-description"
                    rows={3}
                    placeholder="Short note about this upload..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="book-upload-input book-upload-textarea"
                  />
                </div>

                <div className="book-upload-field-full">
                  <label htmlFor="book-tags" className="book-upload-label">
                    Tags
                  </label>
                  <div className="book-upload-tag-box">
                    {tags.map((tag) => (
                      <span key={tag} className="book-upload-tag-pill">
                        #{tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="book-upload-tag-remove"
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
                      className="book-upload-tag-input"
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="book-upload-form-footer">
            {uploading && (
              <div className="book-upload-progress-wrap">
                <div className="book-upload-progress-head">
                  <span>Saving files in this browser...</span>
                  <span>{Math.min(progress, 100)}%</span>
                </div>
                <div className="book-upload-progress-track">
                  <div
                    className="book-upload-progress-bar"
                    style={{ width: `${Math.min(progress, 100)}%` }}
                  />
                </div>
              </div>
            )}

            {status && (
              <div
                role={status.type === 'error' ? 'alert' : 'status'}
                className={`book-upload-alert-banner ${
                  status.type === 'success'
                    ? "book-upload-alert-success"
                    : "book-upload-alert-error"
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

            <div className="book-upload-save-footer">
              <div className="book-upload-destination-block">
                <p className="book-upload-destination-label">Destination</p>
                <p className="book-upload-destination-row">
                  <span className="book-upload-destination-name">
                    <FiFolder aria-hidden="true" />
                    {activeFolderName}
                  </span>
                  {files.length > 0 && (
                    <span className="book-upload-destination-meta">
                      · {files.length} {files.length === 1 ? 'file' : 'files'} ·{' '}
                      {formatBytes(queuedBytes)}
                    </span>
                  )}
                </p>
              </div>

              <button
                type="submit"
                disabled={files.length === 0 || uploading}
                className="book-upload-primary-button book-upload-submit-button"
              >
                {uploading ? (
                  <>
                    <span aria-hidden="true" className="book-upload-spinner" />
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
          </div>
        </form>
      </section>
    </div>,
    document.body,
  );
}
