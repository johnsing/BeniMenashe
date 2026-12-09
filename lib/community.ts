import "server-only";

import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import {
  excerptFromMarkdown,
  readingMinutes,
} from "@/lib/format";
import { normalizeTag, slugify } from "@/lib/slug";

export type Author = {
  id: string;
  name: string;
  username: string;
};

export type FeedPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  readingMinutes: number;
  createdAt: number;
  author: Author;
  tags: string[];
  reactionCount: number;
  commentCount: number;
  reacted: boolean;
  bookmarked: boolean;
};

export type PostDetail = FeedPost & {
  body: string;
  updatedAt: number;
};

export type Comment = {
  id: string;
  body: string;
  createdAt: number;
  author: Author;
};

export type Profile = {
  id: string;
  name: string;
  username: string;
  bio: string;
  createdAt: number;
  postCount: number;
  reactionCount: number;
  followerCount: number;
  followingCount: number;
  followed: boolean;
};

export type TagCount = {
  tag: string;
  count: number;
};

type FeedRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body?: string;
  reading_minutes: number;
  created_at: number;
  updated_at?: number;
  author_id: string;
  author_name: string;
  author_username: string;
  reaction_count: number;
  comment_count: number;
  reacted: number;
  bookmarked: number;
};

const FEED_SELECT = `
  SELECT
    p.id,
    p.slug,
    p.title,
    p.excerpt,
    p.reading_minutes,
    p.created_at,
    u.id AS author_id,
    u.name AS author_name,
    u.username AS author_username,
    (SELECT COUNT(*) FROM reactions r WHERE r.post_id = p.id) AS reaction_count,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count,
    EXISTS(SELECT 1 FROM reactions r WHERE r.post_id = p.id AND r.user_id = ?) AS reacted,
    EXISTS(SELECT 1 FROM bookmarks b WHERE b.post_id = p.id AND b.user_id = ?) AS bookmarked
  FROM posts p
  JOIN users u ON u.id = p.author_id
`;

type ListPostsOptions = {
  viewerId?: string | null;
  sort?: "latest" | "top";
  tag?: string;
  authorId?: string;
  followingOf?: string;
  bookmarkedBy?: string;
  query?: string;
  page?: number;
  pageSize?: number;
};

function mapRow(row: FeedRow): FeedPost {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    excerpt: String(row.excerpt),
    readingMinutes: Number(row.reading_minutes),
    createdAt: Number(row.created_at),
    author: {
      id: String(row.author_id),
      name: String(row.author_name),
      username: String(row.author_username),
    },
    tags: [],
    reactionCount: Number(row.reaction_count),
    commentCount: Number(row.comment_count),
    reacted: Boolean(row.reacted),
    bookmarked: Boolean(row.bookmarked),
  };
}

function attachTags(posts: FeedPost[]) {
  if (posts.length === 0) return posts;

  const placeholders = posts.map(() => "?").join(", ");
  const rows = db
    .prepare(
      `SELECT post_id, tag FROM post_tags WHERE post_id IN (${placeholders}) ORDER BY tag ASC`,
    )
    .all(...posts.map((post) => post.id)) as Array<{
    post_id: string;
    tag: string;
  }>;

  const byPost = new Map<string, string[]>();
  for (const row of rows) {
    const list = byPost.get(String(row.post_id)) ?? [];
    list.push(String(row.tag));
    byPost.set(String(row.post_id), list);
  }

  return posts.map((post) => ({
    ...post,
    tags: byPost.get(post.id) ?? [],
  }));
}

export function listPosts(options: ListPostsOptions = {}) {
  const viewerId = options.viewerId ?? "";
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, options.pageSize ?? 10));

  const where: string[] = [];
  const params: Array<string | number> = [viewerId, viewerId];

  if (options.tag) {
    where.push(
      "EXISTS(SELECT 1 FROM post_tags pt WHERE pt.post_id = p.id AND pt.tag = ?)",
    );
    params.push(options.tag);
  }

  if (options.authorId) {
    where.push("p.author_id = ?");
    params.push(options.authorId);
  }

  if (options.followingOf) {
    where.push(
      "p.author_id IN (SELECT following_id FROM follows WHERE follower_id = ?)",
    );
    params.push(options.followingOf);
  }

  if (options.bookmarkedBy) {
    where.push(
      "EXISTS(SELECT 1 FROM bookmarks bm WHERE bm.post_id = p.id AND bm.user_id = ?)",
    );
    params.push(options.bookmarkedBy);
  }

  if (options.query?.trim()) {
    const escaped = options.query
      .trim()
      .replace(/[\\%_]/g, (match) => `\\${match}`);
    const pattern = `%${escaped}%`;
    where.push(`(
      p.title LIKE ? ESCAPE '\\'
      OR p.excerpt LIKE ? ESCAPE '\\'
      OR p.body LIKE ? ESCAPE '\\'
      OR u.name LIKE ? ESCAPE '\\'
      OR u.username LIKE ? ESCAPE '\\'
      OR EXISTS(
        SELECT 1 FROM post_tags st
        WHERE st.post_id = p.id AND st.tag LIKE ? ESCAPE '\\'
      )
    )`);
    params.push(pattern, pattern, pattern, pattern, pattern, pattern);
  }

  const orderBy =
    options.sort === "top"
      ? "reaction_count DESC, comment_count DESC, p.created_at DESC"
      : "p.created_at DESC";

  const sql = `${FEED_SELECT}
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?`;

  params.push(pageSize + 1, (page - 1) * pageSize);

  const rows = db.prepare(sql).all(...params) as unknown as FeedRow[];
  const hasMore = rows.length > pageSize;
  const posts = attachTags(rows.slice(0, pageSize).map(mapRow));

  return { posts, hasMore };
}

export function getPostBySlug(slug: string, viewerId?: string | null) {
  const viewer = viewerId ?? "";
  const row = db
    .prepare(
      `${FEED_SELECT.replace(
        "p.created_at,",
        "p.created_at, p.updated_at, p.body,",
      )} WHERE p.slug = ?`,
    )
    .get(viewer, viewer, slug) as FeedRow | undefined;

  if (!row) return null;

  const post = mapRow(row) as PostDetail;
  post.body = String(row.body ?? "");
  post.updatedAt = Number(row.updated_at ?? row.created_at);

  const tags = db
    .prepare("SELECT tag FROM post_tags WHERE post_id = ? ORDER BY tag ASC")
    .all(post.id) as Array<{ tag: string }>;
  post.tags = tags.map((tag) => String(tag.tag));

  return post;
}

export function getPostById(id: string, viewerId?: string | null) {
  const row = db
    .prepare("SELECT slug FROM posts WHERE id = ?")
    .get(id) as { slug: string } | undefined;

  if (!row) return null;
  return getPostBySlug(String(row.slug), viewerId);
}

export function getPostAuthorId(postId: string) {
  const row = db
    .prepare("SELECT author_id FROM posts WHERE id = ?")
    .get(postId) as { author_id: string } | undefined;
  return row ? String(row.author_id) : null;
}

export function getComments(postId: string) {
  const rows = db
    .prepare(
      `SELECT c.id, c.body, c.created_at, u.id AS author_id, u.name, u.username
       FROM comments c
       JOIN users u ON u.id = c.author_id
       WHERE c.post_id = ?
       ORDER BY c.created_at ASC`,
    )
    .all(postId) as Array<{
    id: string;
    body: string;
    created_at: number;
    author_id: string;
    name: string;
    username: string;
  }>;

  return rows.map<Comment>((row) => ({
    id: String(row.id),
    body: String(row.body),
    createdAt: Number(row.created_at),
    author: {
      id: String(row.author_id),
      name: String(row.name),
      username: String(row.username),
    },
  }));
}

export function getTags(limit = 50) {
  const rows = db
    .prepare(
      `SELECT tag, COUNT(*) AS count
       FROM post_tags
       GROUP BY tag
       ORDER BY count DESC, tag ASC
       LIMIT ?`,
    )
    .all(limit) as Array<{ tag: string; count: number }>;

  return rows.map<TagCount>((row) => ({
    tag: String(row.tag),
    count: Number(row.count),
  }));
}

export function getProfile(username: string, viewerId?: string | null) {
  const viewer = viewerId ?? "";
  const row = db
    .prepare(
      `SELECT
         u.id, u.name, u.username, u.bio, u.created_at,
         (SELECT COUNT(*) FROM posts p WHERE p.author_id = u.id) AS post_count,
         (SELECT COUNT(*) FROM reactions r JOIN posts p ON p.id = r.post_id WHERE p.author_id = u.id) AS reaction_count,
         (SELECT COUNT(*) FROM follows f WHERE f.following_id = u.id) AS follower_count,
         (SELECT COUNT(*) FROM follows f WHERE f.follower_id = u.id) AS following_count,
         EXISTS(SELECT 1 FROM follows f WHERE f.following_id = u.id AND f.follower_id = ?) AS followed
       FROM users u
       WHERE u.username = ? COLLATE NOCASE`,
    )
    .get(viewer, username) as
    | {
        id: string;
        name: string;
        username: string;
        bio: string;
        created_at: number;
        post_count: number;
        reaction_count: number;
        follower_count: number;
        following_count: number;
        followed: number;
      }
    | undefined;

  if (!row) return null;

  return {
    id: String(row.id),
    name: String(row.name),
    username: String(row.username),
    bio: String(row.bio),
    createdAt: Number(row.created_at),
    postCount: Number(row.post_count),
    reactionCount: Number(row.reaction_count),
    followerCount: Number(row.follower_count),
    followingCount: Number(row.following_count),
    followed: Boolean(row.followed),
  } satisfies Profile;
}

export function getSuggestedUsers(
  viewerId: string | null | undefined,
  limit = 3,
) {
  const viewer = viewerId ?? "";
  const rows = db
    .prepare(
      `SELECT
         u.id, u.name, u.username, u.bio,
         (SELECT COUNT(*) FROM follows f WHERE f.following_id = u.id) AS follower_count
       FROM users u
       WHERE u.id <> ?
         AND NOT EXISTS(
           SELECT 1 FROM follows f
           WHERE f.follower_id = ? AND f.following_id = u.id
         )
       ORDER BY follower_count DESC, u.created_at ASC
       LIMIT ?`,
    )
    .all(viewer, viewer, limit) as Array<{
    id: string;
    name: string;
    username: string;
    bio: string;
    follower_count: number;
  }>;

  return rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    username: String(row.username),
    bio: String(row.bio),
    followerCount: Number(row.follower_count),
  }));
}

export function getCommunityStats() {
  const row = db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM posts) AS posts,
         (SELECT COUNT(*) FROM users) AS members,
         (SELECT COUNT(*) FROM comments) AS comments,
         (SELECT COUNT(*) FROM post_tags) AS tag_links`,
    )
    .get() as {
    posts: number;
    members: number;
    comments: number;
    tag_links: number;
  };

  return {
    posts: Number(row.posts),
    members: Number(row.members),
    comments: Number(row.comments),
    tagLinks: Number(row.tag_links),
  };
}

export function toggleReaction(postId: string, userId: string) {
  const existing = db
    .prepare("SELECT 1 FROM reactions WHERE post_id = ? AND user_id = ?")
    .get(postId, userId);

  if (existing) {
    db.prepare("DELETE FROM reactions WHERE post_id = ? AND user_id = ?").run(
      postId,
      userId,
    );
  } else {
    db.prepare(
      "INSERT OR IGNORE INTO reactions (post_id, user_id, created_at) VALUES (?, ?, ?)",
    ).run(postId, userId, Date.now());
  }

  const countRow = db
    .prepare("SELECT COUNT(*) AS count FROM reactions WHERE post_id = ?")
    .get(postId) as { count: number };

  return { reacted: !existing, count: Number(countRow.count) };
}

export function toggleBookmark(postId: string, userId: string) {
  const existing = db
    .prepare("SELECT 1 FROM bookmarks WHERE post_id = ? AND user_id = ?")
    .get(postId, userId);

  if (existing) {
    db.prepare("DELETE FROM bookmarks WHERE post_id = ? AND user_id = ?").run(
      postId,
      userId,
    );
  } else {
    db.prepare(
      "INSERT OR IGNORE INTO bookmarks (post_id, user_id, created_at) VALUES (?, ?, ?)",
    ).run(postId, userId, Date.now());
  }

  return { bookmarked: !existing };
}

export function toggleFollow(followerId: string, followingId: string) {
  if (followerId === followingId) return null;

  const target = db
    .prepare("SELECT 1 FROM users WHERE id = ?")
    .get(followingId);
  if (!target) return null;

  const existing = db
    .prepare("SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?")
    .get(followerId, followingId);

  if (existing) {
    db.prepare(
      "DELETE FROM follows WHERE follower_id = ? AND following_id = ?",
    ).run(followerId, followingId);
  } else {
    db.prepare(
      "INSERT OR IGNORE INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)",
    ).run(followerId, followingId, Date.now());
  }

  const countRow = db
    .prepare("SELECT COUNT(*) AS count FROM follows WHERE following_id = ?")
    .get(followingId) as { count: number };

  return { followed: !existing, followerCount: Number(countRow.count) };
}

export function createPostRecord(input: {
  authorId: string;
  title: string;
  body: string;
  tags: string[];
}) {
  const id = randomUUID();
  const slug = slugify(input.title);
  const now = Date.now();
  const excerpt = excerptFromMarkdown(input.body);
  const tags = [...new Set(input.tags.map(normalizeTag).filter(Boolean))];

  db.exec("BEGIN");
  try {
    db.prepare(
      `INSERT INTO posts
        (id, author_id, slug, title, body, excerpt, reading_minutes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      input.authorId,
      slug,
      input.title,
      input.body,
      excerpt,
      readingMinutes(input.body),
      now,
      now,
    );

    const insertTag = db.prepare(
      "INSERT INTO post_tags (post_id, tag) VALUES (?, ?)",
    );
    for (const tag of tags) insertTag.run(id, tag);

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return { id, slug };
}

export function updatePostRecord(input: {
  id: string;
  authorId: string;
  title: string;
  body: string;
  tags: string[];
}) {
  const post = db
    .prepare("SELECT author_id FROM posts WHERE id = ?")
    .get(input.id) as { author_id: string } | undefined;

  if (!post || String(post.author_id) !== input.authorId) return false;

  const tags = [...new Set(input.tags.map(normalizeTag).filter(Boolean))];
  const now = Date.now();

  db.exec("BEGIN");
  try {
    db.prepare(
      `UPDATE posts
       SET title = ?, body = ?, excerpt = ?, reading_minutes = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      input.title,
      input.body,
      excerptFromMarkdown(input.body),
      readingMinutes(input.body),
      now,
      input.id,
    );

    db.prepare("DELETE FROM post_tags WHERE post_id = ?").run(input.id);
    const insertTag = db.prepare(
      "INSERT INTO post_tags (post_id, tag) VALUES (?, ?)",
    );
    for (const tag of tags) insertTag.run(input.id, tag);

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return true;
}

export function deletePostRecord(id: string, authorId: string) {
  const result = db
    .prepare("DELETE FROM posts WHERE id = ? AND author_id = ?")
    .run(id, authorId);
  return Number(result.changes) > 0;
}

export function createComment(input: {
  postId: string;
  authorId: string;
  body: string;
}) {
  const id = randomUUID();
  db.prepare(
    "INSERT INTO comments (id, post_id, author_id, body, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(id, input.postId, input.authorId, input.body, Date.now());

  return id;
}

export function deleteComment(id: string, authorId: string) {
  const result = db
    .prepare("DELETE FROM comments WHERE id = ? AND author_id = ?")
    .run(id, authorId);
  return Number(result.changes) > 0;
}

export function getUserForAuth(identifier: string) {
  return db
    .prepare(
      `SELECT id, name, username, email, password_hash AS passwordHash
       FROM users
       WHERE email = ? COLLATE NOCASE OR username = ? COLLATE NOCASE
       LIMIT 1`,
    )
    .get(identifier, identifier) as
    | {
        id: string;
        name: string;
        username: string;
        email: string;
        passwordHash: string | null;
      }
    | undefined;
}

export function emailOrUsernameExists(email: string, username: string) {
  const row = db
    .prepare(
      `SELECT
         EXISTS(SELECT 1 FROM users WHERE email = ? COLLATE NOCASE) AS email_taken,
         EXISTS(SELECT 1 FROM users WHERE username = ? COLLATE NOCASE) AS username_taken`,
    )
    .get(email, username) as {
    email_taken: number;
    username_taken: number;
  };

  return {
    emailTaken: Boolean(row.email_taken),
    usernameTaken: Boolean(row.username_taken),
  };
}

export function createUserRecord(input: {
  name: string;
  username: string;
  email: string;
  passwordHash: string;
}) {
  const id = randomUUID();
  db.prepare(
    `INSERT INTO users (id, name, username, email, password_hash, bio, created_at)
     VALUES (?, ?, ?, ?, ?, '', ?)`,
  ).run(
    id,
    input.name,
    input.username,
    input.email,
    input.passwordHash,
    Date.now(),
  );

  return id;
}

export function updateProfileRecord(input: {
  id: string;
  name: string;
  username: string;
  bio: string;
}) {
  const clash = db
    .prepare(
      "SELECT 1 FROM users WHERE username = ? COLLATE NOCASE AND id <> ?",
    )
    .get(input.username, input.id);
  if (clash) return { ok: false as const, error: "usernameTaken" };

  db.prepare("UPDATE users SET name = ?, username = ?, bio = ? WHERE id = ?").run(
    input.name,
    input.username,
    input.bio,
    input.id,
  );

  return { ok: true as const };
}

export function getUserById(id: string) {
  return db
    .prepare(
      "SELECT id, name, username, email, bio, created_at FROM users WHERE id = ?",
    )
    .get(id) as
    | {
        id: string;
        name: string;
        username: string;
        email: string;
        bio: string;
        created_at: number;
      }
    | undefined;
}
