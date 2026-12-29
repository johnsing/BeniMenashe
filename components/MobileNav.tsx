"use client";

import {
  FiBookOpen,
  FiCalendar,
  FiClock,
  FiHome,
  FiMessageSquare,
  FiSun,
  FiVideo,
} from "react-icons/fi";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

export default function MobileNav() {
  const t = useTranslations("Nav");
  const pathname = usePathname();

  const items = [
    {
      href: "/",
      label: t("home"),
      Icon: FiHome,
      active: pathname === "/",
    },
    {
      href: "/library",
      label: t("libraryShort"),
      Icon: FiBookOpen,
      active:
        pathname.startsWith("/library") &&
        !pathname.startsWith("/library/parashat"),
    },
    {
      href: "/library/parashat",
      label: t("parashatShort"),
      Icon: FiCalendar,
      active: pathname.startsWith("/library/parashat"),
    },
    {
      href: "/calendar",
      label: t("calendar"),
      Icon: FiClock,
      active: pathname.startsWith("/calendar"),
    },
    {
      href: "/zmanim",
      label: t("zmanim"),
      Icon: FiSun,
      active: pathname.startsWith("/zmanim"),
    },
    {
      href: "/videos",
      label: t("videos"),
      Icon: FiVideo,
      active:
        pathname.startsWith("/videos") || pathname.startsWith("/watch"),
    },
    {
      href: "/qa",
      label: t("qa"),
      Icon: FiMessageSquare,
      active: pathname.startsWith("/qa"),
    },
  ];

  return (
    <nav className="mobile-nav" aria-label={t("main")}>
      {items.map(({ href, label, Icon, active }) => (
        <Link
          key={href}
          href={href}
          className={`mobile-nav-item${active ? " is-active" : ""}`}
          aria-current={active ? "page" : undefined}
        >
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
