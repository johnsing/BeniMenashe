import type { SefariaChapter } from "@/lib/sefaria";

export default function ReaderText({
  chapters,
  bookName,
}: {
  chapters: SefariaChapter[];
  bookName: string;
}) {
  return (
    <>
      {chapters.map((chapter) => (
        <section key={chapter.chapter} className="lib-chapter-block">
          {chapters.length > 1 && (
            <h2 className="lib-chapter-title">
              {bookName} {chapter.chapter}
            </h2>
          )}
          {chapter.verses.map((verse, index) => (
            <div key={index} className="lib-verse">
              <span className="lib-verse-num">
                {chapter.startVerse + index}
              </span>
              <p
                className="lib-verse-he"
                dir="rtl"
                lang="he"
                dangerouslySetInnerHTML={{ __html: verse.he }}
              />
              {verse.en && (
                <p
                  className="lib-verse-en"
                  dangerouslySetInnerHTML={{ __html: verse.en }}
                />
              )}
            </div>
          ))}
        </section>
      ))}
    </>
  );
}
