import "server-only";

import type { DatabaseSync } from "node:sqlite";

/**
 * First-run demo content. Real posts and accounts are added on top of this;
 * seeding only happens once, when the database has no users yet.
 */
export function seedDatabase(db: DatabaseSync) {
  const row = db.prepare("SELECT COUNT(*) AS count FROM users").get() as
    | { count: number }
    | undefined;

  if (row && Number(row.count) > 0) return;

  const now = Date.now();
  const hoursAgo = (hours: number) => now - hours * 60 * 60 * 1000;
  const daysAgo = (days: number) => now - days * 24 * 60 * 60 * 1000;

  const users = [
    {
      id: "u_nmenashe",
      name: "N-MENASHE",
      username: "nmenashe",
      email: "hello@nmenashe.local",
      bio: "The official account of the N-MENASHE community — Torah, learning and life together.",
    },
    {
      id: "u_david",
      name: "David HaKohen",
      username: "davidhakohen",
      email: "david@seed.nmenashe.local",
      bio: "Learning Torah in Ma'alot. Writing about parasha, halakha and the journey home.",
    },
    {
      id: "u_naomi",
      name: "Naomi L.",
      username: "naomil",
      email: "naomi@seed.nmenashe.local",
      bio: "Making aliyah with my family. Sharing the practical things we learn on the way.",
    },
    {
      id: "u_shmuel",
      name: "Shmuel T.",
      username: "shmuelt",
      email: "shmuel@seed.nmenashe.local",
      bio: "Teacher, father, and a student of Shabbat.",
    },
    {
      id: "u_lalrin",
      name: "Lalrin K.",
      username: "lalrink",
      email: "lalrin@seed.nmenashe.local",
      bio: "Thadou speaker, Hebrew learner, community volunteer.",
    },
    {
      id: "u_esther",
      name: "Esther M.",
      username: "estherm",
      email: "esther@seed.nmenashe.local",
      bio: "Festivals, family, and the songs we carry with us.",
    },
  ];

  const postTags: Record<string, string[]> = {
    p_welcome: ["community", "torah"],
    p_vayishlach: ["parasha", "torah"],
    p_aliyah: ["aliyah", "israel"],
    p_shabbat: ["halakha", "community"],
    p_thadou: ["thadou", "hebrew", "community"],
    p_sukkot: ["festivals", "community"],
  };

  const posts = [
    {
      id: "p_welcome",
      authorId: "u_nmenashe",
      slug: "welcome-to-the-n-menashe-community",
      title: "Welcome to the N-MENASHE community",
      excerpt:
        "A home for Bnei Menashe to learn together, ask honest questions, and share the road home. Here is how to take part.",
      body: `# Welcome home

This is a place for the Bnei Menashe community — in Manipur, in Israel, and everywhere in between — to learn, write, ask, and encourage one another.

## What you can do here

- **Write a post** about Torah, halakha, aliyah, Hebrew, Thadou, or the everyday life of our community.
- **Ask a question** in the Q&A section. No question is too small.
- **React and comment** to let a writer know their words mattered.
- **Save posts** you want to come back to.
- **Follow** teachers and friends whose writing helps you.

## A few house rules

1. Speak with respect. We are family, even when we disagree.
2. Bring sources when you make a claim about halakha.
3. Do not share private information about another person.
4. Write in the language you know best — Thadou, Hebrew, or English.

> A community is built one careful conversation at a time.

Pull up a chair and introduce yourself in the comments.`,
      createdAt: hoursAgo(2),
    },
    {
      id: "p_vayishlach",
      authorId: "u_david",
      slug: "vayishlach-the-night-jacob-became-israel",
      title: "Vayishlach: the night Jacob became Israel",
      excerpt:
        "Jacob wrestles until dawn, and leaves with a new name and a limp. What does it mean to be renamed by the struggle?",
      body: `## The struggle at the Jabbok

In Parashat Vayishlach, Jacob sends his family across the river and stays alone. A man wrestles with him until dawn.

Jacob does not win by overpowering his opponent. He wins by refusing to let go: *"I will not let you go unless you bless me."*

## A new name

The blessing comes with a new name: **Israel** — one who struggles with God and with people, and prevails.

The Torah does not hide the cost. Jacob leaves with a limp. The name and the wound belong together.

## What this says to us

- Faith is not the absence of struggle.
- A blessing can arrive in the middle of the night.
- We are allowed to hold on and ask for more.

Our community knows something about long journeys and new names. May we, like Jacob, insist on the blessing — and walk forward even with the limp.

*Shabbat shalom.*`,
      createdAt: daysAgo(1),
    },
    {
      id: "p_aliyah",
      authorId: "u_naomi",
      slug: "preparing-for-aliyah-a-practical-checklist",
      title: "Preparing for aliyah: a practical checklist",
      excerpt:
        "Documents, Hebrew, housing, schools, and the emotional load. A working list from our family's aliyah process.",
      body: `## Start earlier than you think

We began our aliyah file eighteen months before the flight. The paperwork was only half of the work.

## The paperwork

- [x] Passport for every family member
- [x] Birth and marriage certificates, apostilled
- [x] Jewish status documents
- [ ] Bank statements for the last six months
- [ ] Medical records and prescriptions

Keep digital and paper copies of everything. Ask your shaliach which documents need a notary.

## Hebrew

Ulpan helped us more than any app. Even twenty minutes a day of listening changes what your ear can hear.

## The inner checklist

- Say goodbye well. Visit the people who raised you.
- Bring one object that makes the new home feel like home.
- Expect a long adjustment. The first year is not a test of your Zionism.

> Aliyah is a move, not a magic trick. Give yourself permission to miss what you left.

If you have walked this road, add your advice in the comments. We are collecting it for the next family.`,
      createdAt: daysAgo(2),
    },
    {
      id: "p_shabbat",
      authorId: "u_shmuel",
      slug: "what-shabbat-means-for-our-community",
      title: "What Shabbat means for our community",
      excerpt:
        "Shabbat is not only a day of rest. It is a weekly rehearsal of the world we are trying to build.",
      body: `## A day that arrives on its own

Shabbat is the one commandment that is described as a gift: a day we do not have to produce anything.

In our villages, Friday afternoon had a rhythm — the last sweeping, the cooking, the washing, the hurry to finish before the light changed. Then the quiet.

## Three things Shabbat teaches

1. **Enough is enough.** We stop even when there is more work to do.
2. **Time can be holy.** Not only places and objects, but hours.
3. **The family table matters.** The meal is a classroom.

## Keeping it in a new place

In Israel, the buses stop and the shops close. In Manipur, we had to make the boundaries ourselves. Either way, the day asks the same question: will you trust that the work can wait?

This week, try one small thing: put the phone away for the first hour of the meal. Let the conversation be the entertainment.

*What is one Shabbat custom your family keeps?*`,
      createdAt: daysAgo(4),
    },
    {
      id: "p_thadou",
      authorId: "u_lalrin",
      slug: "keeping-thadou-alive-alongside-hebrew",
      title: "Keeping Thadou alive alongside Hebrew",
      excerpt:
        "Our children are learning Hebrew at school. At home, we are making sure Thadou still has a seat at the table.",
      body: `## Two languages, one home

There is a fear that comes with aliyah: that the next generation will not understand the songs, the jokes, or the prayers of their grandparents.

We decided that Hebrew would be the language of school and Thadou the language of home.

## What we do

- We name things in both languages at dinner.
- The children call their grandparents every Friday and speak Thadou.
- We write down family stories in Thadou and read them aloud.
- We do not correct a child's Thadou with a Hebrew word. We let the sentence finish.

## A language is a room

Thadou is not a museum piece. It is the room where our parents laugh, argue, and bless. If we stop speaking it, the room closes.

> Hebrew opens the door to the country. Thadou keeps the door to the family open.

What words do you make sure your children know? Share them below.`,
      createdAt: daysAgo(6),
    },
    {
      id: "p_sukkot",
      authorId: "u_esther",
      slug: "sukkot-in-manipur-and-in-israel",
      title: "Sukkot in Manipur and in Israel: one festival, two homes",
      excerpt:
        "The same booths, the same branches, and two very different skies. A memory of Sukkot across two homes.",
      body: `## Building the booth

In Manipur, we built our sukkah from bamboo and banana leaves. The roof was thick enough for shade, thin enough to see the stars.

In Israel, we bought a kit and argued about the instructions. The walls are canvas. The roof is palm fronds. The stars are the same.

## The guests

Sukkot is the festival of guests. Our table has always had room for one more — a neighbor, a soldier, a student far from home.

This year we are inviting families who have recently made aliyah. If you are near Ma'alot, you are welcome.

## A prayer for both homes

> Spread over us the shelter of Your peace.

The booth is temporary. The welcome is not.

*Chag sameach from our table to yours.*`,
      createdAt: daysAgo(9),
    },
  ];

  const comments = [
    {
      id: "c_welcome_1",
      postId: "p_welcome",
      authorId: "u_lalrin",
      body: "Happy to be here. I will start by writing about the words we use at home.",
      createdAt: hoursAgo(1),
    },
    {
      id: "c_welcome_2",
      postId: "p_welcome",
      authorId: "u_david",
      body: "A good home needs good questions. Looking forward to learning with everyone.",
      createdAt: minutesAgo(now, 45),
    },
    {
      id: "c_vayishlach_1",
      postId: "p_vayishlach",
      authorId: "u_shmuel",
      body: "The detail about the limp has stayed with me all week. Thank you, David.",
      createdAt: hoursAgo(18),
    },
    {
      id: "c_aliyah_1",
      postId: "p_aliyah",
      authorId: "u_esther",
      body: "The point about saying goodbye well is so important. We rushed ours and regretted it.",
      createdAt: daysAgo(1),
    },
    {
      id: "c_thadou_1",
      postId: "p_thadou",
      authorId: "u_naomi",
      body: "We do the Friday call to grandparents too. It has become the best part of the week.",
      createdAt: daysAgo(5),
    },
  ];

  const reactions: Array<[string, string]> = [
    ["p_welcome", "u_david"],
    ["p_welcome", "u_naomi"],
    ["p_welcome", "u_shmuel"],
    ["p_welcome", "u_lalrin"],
    ["p_welcome", "u_esther"],
    ["p_vayishlach", "u_nmenashe"],
    ["p_vayishlach", "u_naomi"],
    ["p_vayishlach", "u_shmuel"],
    ["p_vayishlach", "u_esther"],
    ["p_aliyah", "u_nmenashe"],
    ["p_aliyah", "u_david"],
    ["p_aliyah", "u_lalrin"],
    ["p_shabbat", "u_nmenashe"],
    ["p_shabbat", "u_david"],
    ["p_shabbat", "u_lalrin"],
    ["p_thadou", "u_nmenashe"],
    ["p_thadou", "u_david"],
    ["p_thadou", "u_naomi"],
    ["p_thadou", "u_shmuel"],
    ["p_thadou", "u_esther"],
    ["p_sukkot", "u_nmenashe"],
    ["p_sukkot", "u_david"],
    ["p_sukkot", "u_naomi"],
  ];

  const follows: Array<[string, string]> = [
    ["u_david", "u_nmenashe"],
    ["u_naomi", "u_nmenashe"],
    ["u_naomi", "u_david"],
    ["u_shmuel", "u_nmenashe"],
    ["u_shmuel", "u_david"],
    ["u_lalrin", "u_nmenashe"],
    ["u_lalrin", "u_esther"],
    ["u_esther", "u_nmenashe"],
    ["u_esther", "u_david"],
    ["u_nmenashe", "u_david"],
    ["u_nmenashe", "u_naomi"],
    ["u_nmenashe", "u_shmuel"],
    ["u_nmenashe", "u_lalrin"],
    ["u_nmenashe", "u_esther"],
  ];

  const bookmarks: Array<[string, string]> = [
    ["p_aliyah", "u_david"],
    ["p_shabbat", "u_esther"],
    ["p_thadou", "u_naomi"],
  ];

  const insertUser = db.prepare(
    "INSERT INTO users (id, name, username, email, password_hash, bio, created_at) VALUES (?, ?, ?, ?, NULL, ?, ?)",
  );
  const insertPost = db.prepare(
    "INSERT INTO posts (id, author_id, slug, title, body, excerpt, reading_minutes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insertTag = db.prepare(
    "INSERT INTO post_tags (post_id, tag) VALUES (?, ?)",
  );
  const insertComment = db.prepare(
    "INSERT INTO comments (id, post_id, author_id, body, created_at) VALUES (?, ?, ?, ?, ?)",
  );
  const insertReaction = db.prepare(
    "INSERT INTO reactions (post_id, user_id, created_at) VALUES (?, ?, ?)",
  );
  const insertFollow = db.prepare(
    "INSERT INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)",
  );
  const insertBookmark = db.prepare(
    "INSERT INTO bookmarks (post_id, user_id, created_at) VALUES (?, ?, ?)",
  );

  db.exec("BEGIN");

  try {
    for (const user of users) {
      insertUser.run(
        user.id,
        user.name,
        user.username,
        user.email,
        user.bio,
        daysAgo(30),
      );
    }

    for (const post of posts) {
      insertPost.run(
        post.id,
        post.authorId,
        post.slug,
        post.title,
        post.body,
        post.excerpt,
        readingMinutes(post.body),
        post.createdAt,
        post.createdAt,
      );

      for (const tag of postTags[post.id] ?? []) {
        insertTag.run(post.id, tag);
      }
    }

    for (const comment of comments) {
      insertComment.run(
        comment.id,
        comment.postId,
        comment.authorId,
        comment.body,
        comment.createdAt,
      );
    }

    for (const [postId, userId] of reactions) {
      insertReaction.run(postId, userId, now);
    }

    for (const [followerId, followingId] of follows) {
      insertFollow.run(followerId, followingId, now);
    }

    for (const [postId, userId] of bookmarks) {
      insertBookmark.run(postId, userId, now);
    }

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function minutesAgo(now: number, minutes: number) {
  return now - minutes * 60 * 1000;
}

function readingMinutes(body: string) {
  const words = body.trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
}
