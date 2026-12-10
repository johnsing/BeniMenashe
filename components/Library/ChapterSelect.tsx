"use client";

import { useRouter } from "@/i18n/navigation";

export default function ChapterSelect({
  book,
  chapters,
  current,
}: {
  book: string;
  chapters: number;
  current: number;
}) {
  const router = useRouter();

  return (
    <label className="lib-select-wrap">
      <span className="sr-only">Jump to chapter</span>
      <select
        className="lib-select"
        value={current}
        onChange={(event) => {
          router.push(`/library/${book}/${event.target.value}`);
        }}
      >
        {Array.from({ length: chapters }, (_, index) => index + 1).map(
          (chapter) => (
            <option key={chapter} value={chapter}>
              Chapter {chapter}
            </option>
          ),
        )}
      </select>
    </label>
  );
}
