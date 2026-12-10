// content/books.ts — Tanakh books with Hebrew names and Sefaria references

export interface Book {
  slug: string;        // URL-friendly id: "genesis", "i-samuel"
  name: string;        // Display name
  hebrew: string;      // Hebrew name
  sefaria: string;     // Sefaria API ref name: "Genesis", "I Samuel"
  chapters: number;
  section: "Torah" | "Nevi'im" | "Ketuvim";
}

export const BOOKS: Book[] = [
  // Torah
  { slug: "genesis",       name: "Genesis",       hebrew: "בראשית",        sefaria: "Genesis",       chapters: 50,  section: "Torah" },
  { slug: "exodus",        name: "Exodus",        hebrew: "שמות",          sefaria: "Exodus",        chapters: 40,  section: "Torah" },
  { slug: "leviticus",     name: "Leviticus",     hebrew: "ויקרא",         sefaria: "Leviticus",     chapters: 27,  section: "Torah" },
  { slug: "numbers",       name: "Numbers",       hebrew: "במדבר",         sefaria: "Numbers",       chapters: 36,  section: "Torah" },
  { slug: "deuteronomy",   name: "Deuteronomy",   hebrew: "דברים",         sefaria: "Deuteronomy",   chapters: 34,  section: "Torah" },
  // Nevi'im
  { slug: "joshua",        name: "Joshua",        hebrew: "יהושע",         sefaria: "Joshua",        chapters: 24,  section: "Nevi'im" },
  { slug: "judges",        name: "Judges",        hebrew: "שופטים",        sefaria: "Judges",        chapters: 21,  section: "Nevi'im" },
  { slug: "i-samuel",      name: "I Samuel",      hebrew: "שמואל א׳",      sefaria: "I Samuel",      chapters: 31,  section: "Nevi'im" },
  { slug: "ii-samuel",     name: "II Samuel",     hebrew: "שמואל ב׳",      sefaria: "II Samuel",     chapters: 24,  section: "Nevi'im" },
  { slug: "i-kings",       name: "I Kings",       hebrew: "מלכים א׳",      sefaria: "I Kings",       chapters: 22,  section: "Nevi'im" },
  { slug: "ii-kings",      name: "II Kings",      hebrew: "מלכים ב׳",      sefaria: "II Kings",      chapters: 25,  section: "Nevi'im" },
  { slug: "isaiah",        name: "Isaiah",        hebrew: "ישעיהו",        sefaria: "Isaiah",        chapters: 66,  section: "Nevi'im" },
  { slug: "jeremiah",      name: "Jeremiah",      hebrew: "ירמיהו",        sefaria: "Jeremiah",      chapters: 52,  section: "Nevi'im" },
  { slug: "ezekiel",       name: "Ezekiel",       hebrew: "יחזקאל",        sefaria: "Ezekiel",       chapters: 48,  section: "Nevi'im" },
  { slug: "hosea",         name: "Hosea",         hebrew: "הושע",          sefaria: "Hosea",         chapters: 14,  section: "Nevi'im" },
  { slug: "joel",          name: "Joel",          hebrew: "יואל",          sefaria: "Joel",          chapters: 4,   section: "Nevi'im" },
  { slug: "amos",          name: "Amos",          hebrew: "עמוס",          sefaria: "Amos",          chapters: 9,   section: "Nevi'im" },
  { slug: "obadiah",       name: "Obadiah",       hebrew: "עובדיה",        sefaria: "Obadiah",       chapters: 1,   section: "Nevi'im" },
  { slug: "jonah",         name: "Jonah",         hebrew: "יונה",          sefaria: "Jonah",         chapters: 4,   section: "Nevi'im" },
  { slug: "micah",         name: "Micah",         hebrew: "מיכה",          sefaria: "Micah",         chapters: 7,   section: "Nevi'im" },
  { slug: "nahum",         name: "Nahum",         hebrew: "נחום",          sefaria: "Nahum",         chapters: 3,   section: "Nevi'im" },
  { slug: "habakkuk",      name: "Habakkuk",      hebrew: "חבקוק",         sefaria: "Habakkuk",      chapters: 3,   section: "Nevi'im" },
  { slug: "zephaniah",     name: "Zephaniah",     hebrew: "צפניה",         sefaria: "Zephaniah",     chapters: 3,   section: "Nevi'im" },
  { slug: "haggai",        name: "Haggai",        hebrew: "חגי",           sefaria: "Haggai",        chapters: 2,   section: "Nevi'im" },
  { slug: "zechariah",     name: "Zechariah",     hebrew: "זכריה",         sefaria: "Zechariah",     chapters: 14,  section: "Nevi'im" },
  { slug: "malachi",       name: "Malachi",       hebrew: "מלאכי",         sefaria: "Malachi",       chapters: 3,   section: "Nevi'im" },
  // Ketuvim
  { slug: "psalms",        name: "Psalms",        hebrew: "תהלים",         sefaria: "Psalms",        chapters: 150, section: "Ketuvim" },
  { slug: "proverbs",      name: "Proverbs",      hebrew: "משלי",          sefaria: "Proverbs",      chapters: 31,  section: "Ketuvim" },
  { slug: "job",           name: "Job",           hebrew: "איוב",          sefaria: "Job",           chapters: 42,  section: "Ketuvim" },
  { slug: "song-of-songs", name: "Song of Songs", hebrew: "שיר השירים",    sefaria: "Song of Songs", chapters: 8,   section: "Ketuvim" },
  { slug: "ruth",          name: "Ruth",          hebrew: "רות",           sefaria: "Ruth",          chapters: 4,   section: "Ketuvim" },
  { slug: "lamentations",  name: "Lamentations",  hebrew: "איכה",          sefaria: "Lamentations",  chapters: 5,   section: "Ketuvim" },
  { slug: "ecclesiastes",  name: "Ecclesiastes",  hebrew: "קהלת",          sefaria: "Ecclesiastes",  chapters: 12,  section: "Ketuvim" },
  { slug: "esther",        name: "Esther",        hebrew: "אסתר",          sefaria: "Esther",        chapters: 10,  section: "Ketuvim" },
  { slug: "daniel",        name: "Daniel",        hebrew: "דניאל",         sefaria: "Daniel",        chapters: 12,  section: "Ketuvim" },
  { slug: "ezra",          name: "Ezra",          hebrew: "עזרא",          sefaria: "Ezra",          chapters: 10,  section: "Ketuvim" },
  { slug: "nehemiah",      name: "Nehemiah",      hebrew: "נחמיה",         sefaria: "Nehemiah",      chapters: 13,  section: "Ketuvim" },
  { slug: "i-chronicles",  name: "I Chronicles",  hebrew: "דברי הימים א׳", sefaria: "I Chronicles",  chapters: 29,  section: "Ketuvim" },
  { slug: "ii-chronicles", name: "II Chronicles", hebrew: "דברי הימים ב׳", sefaria: "II Chronicles", chapters: 36,  section: "Ketuvim" },
];

export const SECTIONS: Book["section"][] = ["Torah", "Nevi'im", "Ketuvim"];

export const getBook = (slug: string) => BOOKS.find((b) => b.slug === slug);

export const booksBySection = (section: Book["section"]) =>
  BOOKS.filter((b) => b.section === section);
