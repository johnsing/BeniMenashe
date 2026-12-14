import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import {
  FiBookOpen,
  FiCalendar,
  FiClock,
  FiMessageSquare,
  FiTag,
  FiVideo,
} from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import { getViewer } from "@/lib/auth";
import SocialShell from "@/components/Social/SocialShell";

type PortalItem = {
  key: string;
  href: string;
  icon: typeof FiClock;
};

const TOP_ITEMS: PortalItem[] = [
  { key: "history", href: "/history", icon: FiClock },
  { key: "calendar", href: "/calendar", icon: FiCalendar },
  { key: "yeshiva", href: "/yeshiva", icon: FiBookOpen },
  { key: "ask", href: "/qa", icon: FiMessageSquare },
  { key: "shiurim", href: "/videos", icon: FiVideo },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social.explore" });
  return { title: t("title") };
}

export default async function ExplorePage() {
  const viewer = await getViewer();
  const t = await getTranslations("Social.explore");
  const portal = await getTranslations("Portal");
  const label = (key: string) => portal(key);

  return (
    <SocialShell viewer={viewer}>
      <section className="page-head">
        <div>
          <h1>{t("title")}</h1>
          <p className="muted">{t("subtitle")}</p>
        </div>
        <Link href="/tags" className="btn btn-sm">
          <FiTag aria-hidden="true" />
          {t("tags")}
        </Link>
      </section>

      <section className="explore-block" aria-labelledby="explore-top">
        <h2 id="explore-top">{portal("top")}</h2>
        <div className="portal-top">
          {TOP_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.key} href={item.href} className="portal-card">
                <Icon aria-hidden="true" />
                <span>{label(item.key)}</span>
              </Link>
            );
          })}
        </div>
      </section>
    </SocialShell>
  );
}
