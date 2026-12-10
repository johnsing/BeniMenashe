"use client";

import { useState, type ReactNode } from "react";
import { useLocale } from "next-intl";

type Language = "both" | "he" | "en";
type TextSize = "sm" | "md" | "lg";

const LANGUAGE_OPTIONS: { value: Language; label: string }[] = [
  { value: "he", label: "Hebrew" },
  { value: "en", label: "English" },
  { value: "both", label: "Both" },
];

const SIZE_ORDER: TextSize[] = ["sm", "md", "lg"];

export default function ReaderShell({
  children,
  attribution,
}: {
  children: ReactNode;
  attribution?: ReactNode;
}) {
  const locale = useLocale();
  const [language, setLanguage] = useState<Language>(
    locale === "he" ? "he" : "both",
  );
  const [size, setSize] = useState<TextSize>("md");

  const sizeIndex = SIZE_ORDER.indexOf(size);

  return (
    <section
      className="lib-reader-shell"
      data-lang={language}
      data-size={size}
    >
      <div className="lib-toolbar">
        <div className="lib-toolbar-group" role="group" aria-label="Reading language">
          <span className="lib-toolbar-label">Text</span>
          {LANGUAGE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`lib-toggle${language === option.value ? " is-active" : ""}`}
              onClick={() => setLanguage(option.value)}
              aria-pressed={language === option.value}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="lib-toolbar-group" role="group" aria-label="Text size">
          <span className="lib-toolbar-label">Size</span>
          <button
            type="button"
            className="lib-size"
            onClick={() => setSize(SIZE_ORDER[Math.max(0, sizeIndex - 1)])}
            disabled={sizeIndex === 0}
            aria-label="Decrease text size"
          >
            A−
          </button>
          <button
            type="button"
            className="lib-size lib-size-large"
            onClick={() =>
              setSize(SIZE_ORDER[Math.min(SIZE_ORDER.length - 1, sizeIndex + 1)])
            }
            disabled={sizeIndex === SIZE_ORDER.length - 1}
            aria-label="Increase text size"
          >
            A+
          </button>
        </div>
      </div>

      <article className="lib-reader">{children}</article>

      {attribution && <div className="lib-note">{attribution}</div>}
    </section>
  );
}
