// lib/bookLibrary.ts — browser localStorage persistence for the /book upload page

export const BOOK_LIBRARY_STORAGE_KEY = "n-menashe:book-library:v1";
export const MAX_LOCAL_FILE_BYTES = 2 * 1024 * 1024;

export interface BookFolder {
  id: string;
  name: string;
  createdAt: number;
}

export interface BookFile {
  id: string;
  folderId: string | null;
  title: string;
  description: string;
  tags: string[];
  name: string;
  ext: string;
  mime: string;
  size: number;
  dataUrl: string;
  createdAt: number;
}

export interface BookLibrary {
  folders: BookFolder[];
  files: BookFile[];
}

export function emptyBookLibrary(): BookLibrary {
  return { folders: [], files: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isBookFolder(value: unknown): value is BookFolder {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.createdAt === "number" &&
    Number.isFinite(value.createdAt)
  );
}

function isBookFile(value: unknown): value is BookFile {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    (value.folderId === null || typeof value.folderId === "string") &&
    typeof value.title === "string" &&
    typeof value.description === "string" &&
    Array.isArray(value.tags) &&
    value.tags.every((tag) => typeof tag === "string") &&
    typeof value.name === "string" &&
    typeof value.ext === "string" &&
    typeof value.mime === "string" &&
    typeof value.size === "number" &&
    Number.isFinite(value.size) &&
    typeof value.dataUrl === "string" &&
    typeof value.createdAt === "number" &&
    Number.isFinite(value.createdAt)
  );
}

export function parseBookLibrary(raw: string | null): BookLibrary {
  if (!raw) return emptyBookLibrary();

  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data)) return emptyBookLibrary();

    return {
      folders: Array.isArray(data.folders)
        ? data.folders.filter(isBookFolder)
        : [],
      files: Array.isArray(data.files) ? data.files.filter(isBookFile) : [],
    };
  } catch {
    return emptyBookLibrary();
  }
}

export function readBookLibrary(): BookLibrary {
  if (typeof window === "undefined") return emptyBookLibrary();

  try {
    return parseBookLibrary(
      window.localStorage.getItem(BOOK_LIBRARY_STORAGE_KEY),
    );
  } catch {
    return emptyBookLibrary();
  }
}

export function writeBookLibrary(library: BookLibrary): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    BOOK_LIBRARY_STORAGE_KEY,
    JSON.stringify(library),
  );
}

export function isStorageQuotaError(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === "QuotaExceededError" ||
      error.name === "NS_ERROR_DOM_QUOTA_REACHED")
  );
}

export function createRecordId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024)),
  );
  const value = bytes / 1024 ** exponent;
  return `${parseFloat(value.toFixed(1))} ${units[exponent]}`;
}

export function fileExtension(name: string): string {
  const extension = name.split(".").pop();
  return extension && extension !== name
    ? extension.toUpperCase()
    : "FILE";
}

export function fileBaseName(name: string): string {
  return name.replace(/\.[^.]+$/, "") || name;
}

const EXTENSION_MIME: Record<string, string> = {
  PDF: "application/pdf",
  PNG: "image/png",
  JPG: "image/jpeg",
  JPEG: "image/jpeg",
  SVG: "image/svg+xml",
  EPUB: "application/epub+zip",
  ZIP: "application/zip",
  TXT: "text/plain",
};

export function resolveMimeType(file: {
  name: string;
  type?: string;
}): string {
  if (file.type) return file.type;
  return EXTENSION_MIME[fileExtension(file.name)] ?? "application/octet-stream";
}

export function isPdfFile(file: {
  name: string;
  ext?: string;
  mime?: string;
}): boolean {
  const ext = file.ext ?? fileExtension(file.name);
  return (
    ext === "PDF" ||
    file.mime === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  );
}

export function isEpubFile(file: {
  name: string;
  ext?: string;
  mime?: string;
}): boolean {
  const ext = file.ext ?? fileExtension(file.name);
  return (
    ext === "EPUB" ||
    file.mime === "application/epub+zip" ||
    file.name.toLowerCase().endsWith(".epub")
  );
}

export function dataUrlToArrayBuffer(dataUrl: string): ArrayBuffer | null {
  const comma = dataUrl.indexOf(",");
  if (comma < 0) return null;

  const header = dataUrl.slice(0, comma);
  if (!header.includes(";base64")) return null;

  try {
    const binary = atob(dataUrl.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes.buffer;
  } catch {
    return null;
  }
}

export function dataUrlToBlob(
  dataUrl: string,
  fallbackMime = "application/pdf",
): Blob | null {
  const buffer = dataUrlToArrayBuffer(dataUrl);
  if (!buffer) return null;

  const header = dataUrl.slice(0, dataUrl.indexOf(","));
  const mime = /^data:([^;,]+)/.exec(header)?.[1] || fallbackMime;
  return new Blob([buffer], { type: mime });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("File could not be read"));
      }
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error("File could not be read"));
    };
    reader.readAsDataURL(file);
  });
}
