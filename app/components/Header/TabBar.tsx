"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import {
  FiBook,
  FiCalendar,
  FiHeadphones,
  FiHome,
  FiMessageSquare,
  FiVideo,
} from "react-icons/fi";

const tabs = [
  { href: "/", key: "home", Icon: FiHome },
  { href: "/library", key: "library", Icon: FiBook },
  { href: "/videos", key: "videos", Icon: FiVideo },
  { href: "/audio", key: "audio", Icon: FiHeadphones },
  { href: "/qa", key: "qa", Icon: FiMessageSquare },
  { href: "/calendar", key: "calendar", Icon: FiCalendar },
] as const;

export default function TabBar() {
  const t = useTranslations("Nav");
  const pathname = usePathname();

  return (
    <nav className="tabbar" aria-label={t("main")}>
      {tabs.map((tab) => {
        const isActive =
          tab.href === "/"
            ? pathname === "/"
            : pathname.startsWith(tab.href);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={isActive ? "tabbar-item is-active" : "tabbar-item"}
            aria-label={t(tab.key)}
            title={t(tab.key)}
          >
            <span className="tabbar-icon" aria-hidden="true">
              <tab.Icon />
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
