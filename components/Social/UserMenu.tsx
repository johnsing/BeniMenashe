"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { signOut } from "@/lib/actions/auth";
import type { Viewer } from "@/lib/auth";
import Avatar from "./Avatar";

export default function UserMenu({
  viewer,
  locale,
}: {
  viewer: Viewer;
  locale: string;
}) {
  const t = useTranslations("Social.nav");
  const pathname = usePathname();
  const menuRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (menuRef.current) menuRef.current.open = false;
  }, [pathname]);

  return (
    <details className="user-menu" ref={menuRef}>
      <summary aria-label={t("account")}>
        <Avatar name={viewer.name} username={viewer.username} size={36} />
      </summary>
      <div className="user-menu-panel">
        <div className="user-menu-head">
          <strong>{viewer.name}</strong>
          <span className="muted">@{viewer.username}</span>
        </div>
        <Link href={`/u/${viewer.username}`}>{t("profile")}</Link>
        <Link href="/bookmarks">{t("bookmarks")}</Link>
        <Link href="/settings">{t("settings")}</Link>
        <Link href="/write">{t("write")}</Link>
        <form action={signOut}>
          <input type="hidden" name="locale" value={locale} />
          <button type="submit">{t("signout")}</button>
        </form>
      </div>
    </details>
  );
}
