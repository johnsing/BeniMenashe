"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { updateProfile } from "@/lib/actions/social";
import type { Viewer } from "@/lib/auth";
import Avatar from "./Avatar";

export default function SettingsForm({ viewer }: { viewer: Viewer }) {
  const locale = useLocale();
  const t = useTranslations("Social.settings");
  const tErrors = useTranslations("Social.errors");
  const [state, formAction, pending] = useActionState(updateProfile, undefined);
  const error = state?.error ? tErrors(state.error) : null;

  return (
    <form action={formAction} className="settings-form">
      <input type="hidden" name="locale" value={locale} />
      <div className="settings-identity">
        <Avatar name={viewer.name} username={viewer.username} size={64} />
        <div>
          <strong>{viewer.name}</strong>
          <span className="muted">@{viewer.username}</span>
        </div>
      </div>

      <label className="field">
        <span>{t("name")}</span>
        <input
          name="name"
          className="input"
          defaultValue={viewer.name}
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
          defaultValue={viewer.username}
          pattern="[A-Za-z0-9_]{3,24}"
          title={t("usernameHint")}
          minLength={3}
          maxLength={24}
          required
        />
        <small className="field-hint">{t("usernameHint")}</small>
      </label>

      <label className="field">
        <span>{t("bio")}</span>
        <textarea
          name="bio"
          className="input"
          defaultValue={viewer.bio}
          maxLength={300}
          rows={4}
        />
        <small className="field-hint">{t("bioHint")}</small>
      </label>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? t("saving") : t("save")}
      </button>
    </form>
  );
}
