// content/qa.ts — seeded Q&A questions and shared types

export interface Question {
  id: string;
  title: string;
  excerpt: string;
  author: string;
  avatar: string;
  votes: number;
  answers: number; // denormalized count (kept in sync with answers store)
  views: number;
  tags: string[];
  createdAtTs: number;
  isResolved: boolean;
}

export interface Answer {
  id: string;
  author: string;
  body: string;
  createdAtTs: number;
}

export const INITIAL_QUESTIONS: Question[] = [
  {
    id: "1",
    title: "Why does the Torah repeat the Mishkan details in Vayakhel?",
    excerpt:
      "Terumah and Vayakhel describe the same items almost word for word. What's the purpose of the repetition?",
    author: "Yitzchak G.",
    avatar: "YG",
    votes: 22,
    answers: 2,
    views: 340,
    tags: ["Torah", "Parasha"],
    createdAtTs: Date.now() - 26 * 60 * 60_000,
    isResolved: true,
  },
  {
    id: "2",
    title: "What is the difference between korban olah and korban chatat?",
    excerpt:
      "Trying to understand why some offerings are fully burned while others are eaten by the kohanim...",
    author: "David L.",
    avatar: "DL",
    votes: 14,
    answers: 1,
    views: 120,
    tags: ["Torah", "Vayikra"],
    createdAtTs: Date.now() - 6 * 60 * 60_000,
    isResolved: true,
  },
  {
    id: "3",
    title: "Best commentary for beginners on Psalms?",
    excerpt:
      "Looking for something accessible in English that explains the historical context of each mizmor...",
    author: "Sarah C.",
    avatar: "SC",
    votes: 8,
    answers: 0,
    views: 95,
    tags: ["Tehillim", "Study"],
    createdAtTs: Date.now() - 2 * 60 * 60_000,
    isResolved: false,
  },
  {
    id: "4",
    title: "How do you remember the order of the Torah portions?",
    excerpt:
      "There are 54 parashiyot and I keep mixing up the order in the middle of Bereshit...",
    author: "Miriam K.",
    avatar: "MK",
    votes: 5,
    answers: 1,
    views: 61,
    tags: ["Torah", "Study"],
    createdAtTs: Date.now() - 40 * 60_000,
    isResolved: false,
  },
];

export const POPULAR_TAGS = [
  "All",
  "Torah",
  "Parasha",
  "Tehillim",
  "Halacha",
  "Hebrew",
  "Study",
];
