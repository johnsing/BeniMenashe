"use client";

import {
  FiBookmark,
  FiCompass,
  FiEdit3,
  FiHome,
  FiUser,
} from "react-icons/fi";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import type { Viewer } from "@/lib/auth";

export default function MobileNav({ viewer }: { viewer: Viewer | null }) {
  const t = useTranslations("Social.nav");
  const pathname = usePathname();

  const items = [
    { href: "/", label: t("home"), Icon: FiHome },
    { href: "/explore", label: t("explore"), Icon: FiCompass },
    {
      href: viewer ? "/write" : "/login",
      label: t("write"),
      Icon: FiEdit3,
    },
    { href: "/bookmarks", label: t("bookmarks"), Icon: FiBookmark },
    {
      href: viewer ? `/u/${viewer.username}` : "/login",
      label: t("me"),
      Icon: FiUser,
    },
  ];

  return (
    <nav className="mobile-nav" aria-label={t("main")}>
      {items.map(({ href, label, Icon }) => {
        const active =
          href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={label}
            href={href}
            className={`mobile-nav-item${active ? " is-active" : ""}`}
          >
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
