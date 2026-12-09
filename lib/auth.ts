import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "@/i18n/navigation";
import { db } from "@/lib/db";

export const SESSION_COOKIE = "nm_session";
const SESSION_DAYS = 30;

export type Viewer = {
  id: string;
  name: string;
  username: string;
  email: string;
  bio: string;
  createdAt: number;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = db
    .prepare(
      `SELECT u.id, u.name, u.username, u.email, u.bio, u.created_at AS createdAt
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .get(hashToken(token), Date.now()) as
    | {
        id: string;
        name: string;
        username: string;
        email: string;
        bio: string;
        createdAt: number;
      }
    | undefined;

  if (!row) return null;

  return {
    id: String(row.id),
    name: String(row.name),
    username: String(row.username),
    email: String(row.email),
    bio: String(row.bio),
    createdAt: Number(row.createdAt),
  };
});

export async function requireViewer(locale: string): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) {
    return redirect({ href: "/login", locale }) as never;
  }
  return viewer;
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;

  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now());
  db.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
  ).run(hashToken(token), userId, expiresAt, Date.now());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(
      hashToken(token),
    );
  }

  cookieStore.delete(SESSION_COOKIE);
}
