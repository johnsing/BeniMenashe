"use client";

import { FiBookOpen, FiCalendar } from "react-icons/fi";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

export default function MobileNav() {
  const t = useTranslations("Nav");
  const pathname = usePathname();

  const items = [
    {
      href: "/library",
      label: t("library"),
      Icon: FiBookOpen,
      active:
        pathname.startsWith("/library") &&
        !pathname.startsWith("/library/parashat"),
    },
    {
      href: "/library/parashat",
      label: t("parashat"),
      Icon: FiCalendar,
      active: pathname.startsWith("/library/parashat"),
    },
  ];

  return (
    <nav className="mobile-nav" aria-label={t("main")}>
      {items.map(({ href, label, Icon, active }) => (
        <Link
          key={href}
          href={href}
          className={`mobile-nav-item${active ? " is-active" : ""}`}
        >
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
