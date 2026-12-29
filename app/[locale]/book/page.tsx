'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Link } from '@/i18n/navigation';

interface QueuedFile {
  id: string;
  file: File;
  name: string;
  size: string;
  ext: string;
}

const FOLDER_OPTIONS = [
  { id: 'root', label: 'Library (Root)', theme: 'indigo' },
  { id: 'nav', label: 'Navigation & UI', theme: 'indigo' },
  { id: 'study', label: 'Study & Reading', theme: 'emerald' },
  { id: 'themes', label: 'Themes & Status', theme: 'amber' },
  { id: 'social', label: 'Social & Feedback', theme: 'rose' },
];

const THEME_STYLES: Record<string, { tab: string; box: string; badge: string }> = {
  indigo: {
    tab: 'bg-indigo-500',
    box: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
    badge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
  },
  emerald: {
    tab: 'bg-emerald-500',
    box: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  amber: {
    tab: 'bg-amber-500',
    box: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  },
  rose: {
    tab: 'bg-rose-500',
    box: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
    badge: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  },
};

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function UploadPage() {
  const [darkMode, setDarkMode] = useState(false);
  const [folders, setFolders] = useState(FOLDER_OPTIONS);
  const [selectedFolder, setSelectedFolder] = useState('study');
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(['reading', 'library']);

  const [files, setFiles] = useState<QueuedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploaded, setUploaded] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('library-theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
      // The saved theme can only be read after mount (localStorage is unavailable during SSR).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDarkMode(true);
    }
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('library-theme', next ? 'dark' : 'light');
  };

  const addFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const added: QueuedFile[] = Array.from(fileList).map((file) => {
      const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
      return {
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        file,
        name: file.name,
        size: formatBytes(file.size),
        ext,
      };
    });
    setFiles((prev) => [...prev, ...added]);
    setUploaded(false);
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleAddFolder = () => {
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    const id = trimmed.toLowerCase().replace(/\s+/g, '-');
    setFolders((prev) => [...prev, { id, label: trimmed, theme: 'indigo' }]);
    setSelectedFolder(id);
    setNewFolderName('');
    setShowNewFolder(false);
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      const val = tagInput.trim().toLowerCase();
      if (!tags.includes(val)) setTags((prev) => [...prev, val]);
      setTagInput('');
    }
  };

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) return;

    setUploading(true);
    setProgress(10);

    // Replace this simulated progress with a real fetch('/api/upload', { method: 'POST', body: formData })
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setUploading(false);
          setUploaded(true);
          return 100;
        }
        return prev + 18;
      });
    }, 180);
  };

  const activeFolder = folders.find((f) => f.id === selectedFolder) || folders[0];
  const style = THEME_STYLES[activeFolder.theme] || THEME_STYLES.indigo;

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-[#181c2e] transition-colors dark:bg-[#0f1117] dark:text-[#f3f4f6]">
      <div className="mx-auto max-w-5xl px-6 py-10">
        {/* Header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/library"
              className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              ← Back to Library
            </Link>
            <h1 className="text-3xl font-bold tracking-tight">Upload to Library</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Add books, PDFs, or icon packs into any folder
            </p>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium shadow-sm transition hover:border-indigo-500 dark:border-slate-800 dark:bg-[#181b25]"
          >
            <span>{darkMode ? '☀️ Light' : '🌙 Dark'}</span>
          </button>
        </header>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Upload Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#181b25] lg:col-span-2"
          >
            {/* Dropzone */}
            <div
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
              className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10'
                  : 'border-slate-300 hover:border-indigo-400 dark:border-slate-700'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => addFiles(e.target.files)}
              />
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
              </div>
              <p className="text-sm font-semibold">Click to browse or drag & drop files</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                PDF, EPUB, SVG, PNG, ZIP up to 50 MB each
              </p>
            </div>

            {/* File Queue */}
            {files.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Queued Files ({files.length})
                </p>
                {files.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-700/70 dark:bg-[#0f1117]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`rounded-md px-2 py-1 text-[10px] font-bold ${style.badge}`}>
                        {item.ext}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{item.size}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(item.id)}
                      className="ml-3 text-slate-400 hover:text-rose-500"
                      aria-label="Remove file"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Destination Folder */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-medium">Destination Folder</label>
                <button
                  type="button"
                  onClick={() => setShowNewFolder((prev) => !prev)}
                  className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {showNewFolder ? 'Cancel' : '+ Create New Folder'}
                </button>
              </div>
              <select
                value={selectedFolder}
                onChange={(e) => setSelectedFolder(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-[#0f1117]"
              >
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.label}
                  </option>
                ))}
              </select>

              {showNewFolder && (
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    placeholder="New folder name..."
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-[#0f1117]"
                  />
                  <button
                    type="button"
                    onClick={handleAddFolder}
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    Add
                  </button>
                </div>
              )}
            </div>

            {/* Metadata */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium">Title / Book Name</label>
                <input
                  type="text"
                  placeholder="e.g. Sefer Bereishit"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-[#0f1117]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium">Description</label>
                <textarea
                  rows={3}
                  placeholder="Short note about this upload..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-[#0f1117]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium">Tags</label>
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-[#0f1117]">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
                    >
                      #{tag}
                      <button type="button" onClick={() => removeTag(tag)} className="hover:text-rose-500">
                        ×
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    placeholder="Type tag & press Enter"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    className="flex-1 bg-transparent px-2 py-1 text-sm outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            {uploading && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span>Uploading files...</span>
                  <span>{Math.min(progress, 100)}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full bg-indigo-600 transition-all duration-200"
                    style={{ width: `${Math.min(progress, 100)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Confirmation */}
            {uploaded && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                ✓ Uploaded {files.length} file(s) to <strong>{activeFolder.label}</strong>
              </div>
            )}

            <button
              type="submit"
              disabled={files.length === 0 || uploading}
              className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? 'Uploading...' : `Upload ${files.length > 0 ? `${files.length} File(s)` : 'Files'}`}
            </button>
          </form>

          {/* Live Folder Card Preview */}
          <aside className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Live Folder Preview
            </h2>
            <div>
              <div className={`ml-3.5 h-4 w-20 rounded-t-lg ${style.tab}`} />
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#181b25]">
                <div className={`mb-3.5 grid grid-cols-2 gap-2.5 rounded-xl p-3 ${style.box}`}>
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="flex aspect-square items-center justify-center rounded-lg bg-white/85 text-xs font-bold shadow-sm dark:bg-[#181b25]/80"
                    >
                      {files[i] ? files[i].ext : 'ICON'}
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{title || activeFolder.label}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {files.length} files
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {description || `Uploading to ${activeFolder.label}`}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}