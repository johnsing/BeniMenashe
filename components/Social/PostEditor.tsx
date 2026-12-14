"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  FiBold,
  FiCode,
  FiEdit3,
  FiEye,
  FiItalic,
  FiLink,
  FiList,
  FiMessageSquare,
  FiType,
} from "react-icons/fi";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { createPost, updatePost } from "@/lib/actions/posts";
import Markdown from "./Markdown";

const HEADING_PREFIX = /^#{1,6}\s+/;
const QUOTE_PREFIX = /^>\s?/;
const LIST_PREFIX = /^[-*+]\s+/;

function ToolButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="editor-tool"
      title={label}
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export default function PostEditor({
  mode,
  postId,
  initialTitle = "",
  initialTags = "",
  initialBody = "",
  cancelHref = "/",
}: {
  mode: "create" | "edit";
  postId?: string;
  initialTitle?: string;
  initialTags?: string;
  initialBody?: string;
  cancelHref?: string;
}) {
  const locale = useLocale();
  const t = useTranslations("Social.editor");
  const tErrors = useTranslations("Social.errors");
  const [title, setTitle] = useState(initialTitle);
  const [tags, setTags] = useState(initialTags);
  const [body, setBody] = useState(initialBody);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [pendingSelection, setPendingSelection] = useState<{
    start: number;
    end: number;
  } | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const savedSelection = useRef<{ start: number; end: number } | null>(null);

  const action = mode === "edit" ? updatePost : createPost;
  const [state, formAction, pending] = useActionState(action, undefined);
  const error = state?.error ? tErrors(state.error) : null;

  useEffect(() => {
    if (!pendingSelection) return;

    const textarea = bodyRef.current;
    if (!textarea) return;

    textarea.focus();
    textarea.setSelectionRange(pendingSelection.start, pendingSelection.end);
  }, [pendingSelection]);

  function replaceBody(
    next: string,
    selectionStart: number,
    selectionEnd: number,
  ) {
    setBody(next);
    setPendingSelection({ start: selectionStart, end: selectionEnd });
  }

  function rememberSelection() {
    const textarea = bodyRef.current;
    if (!textarea) return;

    savedSelection.current = {
      start: textarea.selectionStart,
      end: textarea.selectionEnd,
    };
  }

  function getSelection() {
    const textarea = bodyRef.current;
    if (!textarea) return null;

    const current = {
      start: textarea.selectionStart,
      end: textarea.selectionEnd,
    };
    const saved = savedSelection.current;
    savedSelection.current = null;

    // Tapping a toolbar button can blur the textarea and collapse the
    // selection; fall back to the range captured on pointer-down.
    if (current.start === current.end && saved && saved.start !== saved.end) {
      return saved;
    }

    return current;
  }

  function wrapSelection(before: string, after: string) {
    const selection = getSelection();
    if (!selection) return;

    const { start, end } = selection;
    const selected = body.slice(start, end);
    const next =
      body.slice(0, start) + before + selected + after + body.slice(end);
    const innerStart = start + before.length;

    replaceBody(next, innerStart, innerStart + selected.length);
  }

  function toggleLinePrefix(prefix: string, stripPattern: RegExp) {
    const selection = getSelection();
    if (!selection) return;

    const { start, end } = selection;
    const lineStart = body.lastIndexOf("\n", start - 1) + 1;
    const nextBreak = body.indexOf("\n", end);
    const lineEnd = nextBreak === -1 ? body.length : nextBreak;
    const lines = body.slice(lineStart, lineEnd).split("\n");
    const removing = lines.every((line) => stripPattern.test(line));
    const block = lines
      .map((line) => {
        const stripped = line.replace(stripPattern, "");
        return removing ? stripped : prefix + stripped;
      })
      .join("\n");

    const next = body.slice(0, lineStart) + block + body.slice(lineEnd);
    const blockEnd = lineStart + block.length;

    if (start === end) {
      replaceBody(next, blockEnd, blockEnd);
    } else {
      replaceBody(next, lineStart, blockEnd);
    }
  }

  function insertLink() {
    const selection = getSelection();
    if (!selection) return;

    const { start, end } = selection;
    const selected = body.slice(start, end) || t("linkPlaceholder");
    const url = "https://";
    const next = `${body.slice(0, start)}[${selected}](${url})${body.slice(end)}`;
    const urlStart = start + selected.length + 3;

    replaceBody(next, urlStart, urlStart + url.length);
  }

  function handleBodyKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return;

    const key = event.key.toLowerCase();
    if (key === "b") {
      event.preventDefault();
      wrapSelection("**", "**");
    } else if (key === "i") {
      event.preventDefault();
      wrapSelection("*", "*");
    } else if (key === "k") {
      event.preventDefault();
      insertLink();
    }
  }

  return (
    <form action={formAction} className="editor">
      <input type="hidden" name="locale" value={locale} />
      {mode === "edit" && postId && (
        <input type="hidden" name="postId" value={postId} />
      )}

      <div className="editor-head">
        <div>
          <h1>{mode === "edit" ? t("editTitle") : t("newTitle")}</h1>
          <p className="muted">{t("markdownHint")}</p>
        </div>
        <Link href={cancelHref} className="btn btn-ghost">
          {t("cancel")}
        </Link>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <label className="field">
        <span>{t("title")}</span>
        <input
          name="title"
          className="input editor-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={t("titlePlaceholder")}
          minLength={5}
          maxLength={120}
          required
        />
      </label>

      <label className="field">
        <span>{t("tags")}</span>
        <input
          name="tags"
          className="input"
          value={tags}
          onChange={(event) => setTags(event.target.value)}
          placeholder="torah, parasha, community"
          maxLength={120}
        />
        <small className="field-hint">{t("tagsHint")}</small>
      </label>

      <div className="editor-tabs" role="tablist" aria-label={t("body")}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "write"}
          className={tab === "write" ? "is-active" : undefined}
          onClick={() => setTab("write")}
        >
          <FiEdit3 aria-hidden="true" /> {t("write")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "preview"}
          className={tab === "preview" ? "is-active" : undefined}
          onClick={() => setTab("preview")}
        >
          <FiEye aria-hidden="true" /> {t("preview")}
        </button>
      </div>

      {tab === "write" ? (
        <div className="editor-write">
          <div
            className="editor-toolbar"
            role="toolbar"
            aria-label={t("formatting")}
            onPointerDown={rememberSelection}
            onMouseDown={rememberSelection}
          >
            <ToolButton
              label={t("heading")}
              onClick={() => toggleLinePrefix("## ", HEADING_PREFIX)}
            >
              <FiType aria-hidden="true" />
            </ToolButton>
            <span className="editor-tool-sep" aria-hidden="true" />
            <ToolButton
              label={t("bold")}
              onClick={() => wrapSelection("**", "**")}
            >
              <FiBold aria-hidden="true" />
            </ToolButton>
            <ToolButton
              label={t("italic")}
              onClick={() => wrapSelection("*", "*")}
            >
              <FiItalic aria-hidden="true" />
            </ToolButton>
            <ToolButton
              label={t("code")}
              onClick={() => wrapSelection("`", "`")}
            >
              <FiCode aria-hidden="true" />
            </ToolButton>
            <span className="editor-tool-sep" aria-hidden="true" />
            <ToolButton
              label={t("quote")}
              onClick={() => toggleLinePrefix("> ", QUOTE_PREFIX)}
            >
              <FiMessageSquare aria-hidden="true" />
            </ToolButton>
            <ToolButton
              label={t("list")}
              onClick={() => toggleLinePrefix("- ", LIST_PREFIX)}
            >
              <FiList aria-hidden="true" />
            </ToolButton>
            <span className="editor-tool-sep" aria-hidden="true" />
            <ToolButton label={t("link")} onClick={insertLink}>
              <FiLink aria-hidden="true" />
            </ToolButton>
          </div>

          <textarea
            ref={bodyRef}
            name="body"
            className="input editor-body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={handleBodyKeyDown}
            onFocus={() => {
              savedSelection.current = null;
            }}
            placeholder={t("bodyPlaceholder")}
            minLength={20}
            maxLength={30000}
            rows={18}
            dir="auto"
            required
          />
        </div>
      ) : (
        <>
          <input type="hidden" name="body" value={body} />
          <div className="editor-preview">
            {body.trim() ? (
              <Markdown>{body}</Markdown>
            ) : (
              <p className="muted">{t("previewEmpty")}</p>
            )}
          </div>
        </>
      )}

      <div className="editor-foot">
        <span className="muted">
          {t("characters", { count: body.length })}
        </span>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending
            ? t("publishing")
            : mode === "edit"
              ? t("update")
              : t("publish")}
        </button>
      </div>
    </form>
  );
}
