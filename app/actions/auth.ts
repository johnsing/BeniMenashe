"use server";

import { redirect } from "@/i18n/navigation";
import { createSession, destroySession } from "@/lib/auth";
import {
  createUserRecord,
  emailOrUsernameExists,
  getUserForAuth,
} from "@/lib/community";
import { hashPassword, verifyPassword } from "@/lib/password";

export type AuthValues = {
  name?: string;
  username?: string;
  email?: string;
  identifier?: string;
};

export type AuthState = { error?: string; values?: AuthValues } | undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z0-9_]{3,24}$/;

function localeFrom(formData: FormData) {
  const value = String(formData.get("locale") ?? "td");
  return value === "he" || value === "en" ? value : "td";
}

export async function signUp(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const locale = localeFrom(formData);
  const name = String(formData.get("name") ?? "").trim();
  const username = String(formData.get("username") ?? "")
    .trim()
    .toLowerCase();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const values = { name, username, email };

  if (name.length < 2 || name.length > 60) return { error: "nameInvalid", values };
  if (!USERNAME_RE.test(username)) return { error: "usernameInvalid", values };
  if (!EMAIL_RE.test(email) || email.length > 200)
    return { error: "emailInvalid", values };
  if (password.length < 8 || password.length > 200)
    return { error: "passwordInvalid", values };

  const exists = emailOrUsernameExists(email, username);
  if (exists.emailTaken) return { error: "emailTaken", values };
  if (exists.usernameTaken) return { error: "usernameTaken", values };

  let userId: string;
  try {
    const passwordHash = await hashPassword(password);
    userId = createUserRecord({ name, username, email, passwordHash });
  } catch {
    return { error: "serverError", values };
  }

  await createSession(userId);
  redirect({ href: "/", locale });
}

export async function signIn(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const locale = localeFrom(formData);
  const identifier = String(formData.get("identifier") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const values = { identifier };

  if (!identifier || !password) return { error: "invalidCredentials", values };

  const user = getUserForAuth(identifier);
  const valid = user
    ? await verifyPassword(password, user.passwordHash)
    : false;

  if (!user || !valid) return { error: "invalidCredentials", values };

  await createSession(user.id);
  redirect({ href: "/", locale });
}

export async function signOut(formData: FormData) {
  const locale = localeFrom(formData);
  await destroySession();
  redirect({ href: "/", locale });
}
