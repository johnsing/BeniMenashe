"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { signIn, signUp } from "@/app/actions/auth";

export default function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const locale = useLocale();
  const t = useTranslations("Social.auth");
  const tErrors = useTranslations("Social.errors");
  const isSignIn = mode === "signin";
  const [state, formAction, pending] = useActionState(
    isSignIn ? signIn : signUp,
    undefined,
  );

  const error = state?.error ? tErrors(state.error) : null;

  return (
    <form action={formAction} className="auth-form">
      <input type="hidden" name="locale" value={locale} />

      {!isSignIn && (
        <>
          <label className="field">
            <span>{t("name")}</span>
            <input
              name="name"
              className="input"
              autoComplete="name"
              defaultValue={state?.values?.name ?? ""}
              minLength={2}
              maxLength={60}
              required
            />
          </label>
          <label className="field">
            <span>{t("username")}</span>
            <input
              name="username"
              className="input"
              autoComplete="username"
              defaultValue={state?.values?.username ?? ""}
              pattern="[A-Za-z0-9_]{3,24}"
              title={t("usernameHint")}
              minLength={3}
              maxLength={24}
              required
            />
            <small className="field-hint">{t("usernameHint")}</small>
          </label>
        </>
      )}

      {isSignIn ? (
        <label className="field">
          <span>{t("identifier")}</span>
          <input
            name="identifier"
            className="input"
            autoComplete="username"
            defaultValue={state?.values?.identifier ?? ""}
            required
          />
        </label>
      ) : (
        <label className="field">
          <span>{t("email")}</span>
          <input
            name="email"
            type="email"
            className="input"
            autoComplete="email"
            defaultValue={state?.values?.email ?? ""}
            maxLength={200}
            required
          />
        </label>
      )}

      <label className="field">
        <span>{t("password")}</span>
        <input
          name="password"
          type="password"
          className="input"
          autoComplete={isSignIn ? "current-password" : "new-password"}
          minLength={8}
          maxLength={200}
          required
        />
        {!isSignIn && (
          <small className="field-hint">{t("passwordHint")}</small>
        )}
      </label>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="btn btn-primary btn-block" disabled={pending}>
        {pending ? t("pleaseWait") : isSignIn ? t("signIn") : t("signUp")}
      </button>

      <p className="auth-switch muted">
        {isSignIn ? t("noAccount") : t("haveAccount")}{" "}
        <Link href={isSignIn ? "/signup" : "/login"}>
          {isSignIn ? t("createOne") : t("signInLink")}
        </Link>
      </p>
    </form>
  );
}
