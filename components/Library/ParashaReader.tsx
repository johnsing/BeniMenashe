import { FiExternalLink } from "react-icons/fi";
import { getSefariaText, parseStart } from "@/lib/sefaria";
import ReaderShell from "./ReaderShell";
import ReaderText from "./ReaderText";
import SefariaNote from "./SefariaNote";

/** Header + bilingual reader shared by the weekly and per-portion pages. */
export default async function ParashaReader({
  name,
  hebrew,
  sourceRef,
  range,
  kicker,
  bookName,
}: {
  name: string;
  hebrew: string;
  sourceRef: string;
  range: string;
  kicker: string;
  bookName: string;
}) {
  const start = parseStart(sourceRef);
  const text = await getSefariaText(sourceRef, start.chapter, start.verse);
  const verseCount =
    text?.chapters.reduce((sum, item) => sum + item.verses.length, 0) ?? 0;
  const sefariaHref = `https://www.sefaria.org/${encodeURIComponent(sourceRef)}`;

  return (
    <>
      <header className="lib-reader-head">
        <div className="lib-reader-head-copy">
          <p className="lib-kicker">{kicker}</p>
          <h1>
            <span className="lib-reader-he" lang="he" dir="rtl">
              {hebrew}
            </span>{" "}
            {name}
          </h1>
          <p className="muted">
            {range}
            {verseCount > 0 ? ` · ${verseCount} verses` : ""}
          </p>
        </div>
      </header>

      {!text || verseCount === 0 ? (
        <div className="empty-state">
          <p>Couldn’t load this portion right now.</p>
          <a
            href={sefariaHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn"
          >
            Open on Sefaria
            <FiExternalLink aria-hidden="true" />
          </a>
        </div>
      ) : (
        <ReaderShell
          attribution={<SefariaNote text={text} href={sefariaHref} />}
        >
          <ReaderText chapters={text.chapters} bookName={bookName} />
        </ReaderShell>
      )}
    </>
  );
}
