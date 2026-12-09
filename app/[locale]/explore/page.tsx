import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getViewer } from "@/lib/auth";
import SocialShell from "@/app/components/Social/SocialShell";

type PortalItem = {
  key: string;
  href: string;
};

const TOP_ITEMS: PortalItem[] = [
  { key: "history", href: "/history" },
  { key: "calendar", href: "/calendar" },
  { key: "yeshiva", href: "/yeshiva" },
  { key: "ask", href: "/qa" },
  { key: "shiurim", href: "/videos" },
];

const LEARNING_ITEMS: PortalItem[] = [
  { key: "midrasha", href: "/midrasha" },
  { key: "yeshivaBoys", href: "/yeshiva-boys" },
  { key: "scholarships", href: "/scholarships" },
  { key: "aliyah", href: "/aliyah" },
  { key: "soldiers", href: "/soldiers" },
];

const QUICK_ITEMS: PortalItem[] = [
  { key: "ask", href: "/qa" },
  { key: "answers", href: "/qa" },
  { key: "festivals", href: "/festivals" },
  { key: "parasha", href: "/library/parashat" },
  { key: "halakha", href: "/halakha" },
  { key: "kids", href: "/kids" },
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

function PortalCards({
  items,
  label,
}: {
  items: PortalItem[];
  label: (key: string) => string;
}) {
  return (
    <div className="portal-group">
      {items.map((item) => (
        <Link key={item.key} href={item.href} className="portal-card">
          {label(item.key)}
        </Link>
      ))}
    </div>
  );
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
          {t("tags")}
        </Link>
      </section>

      <section className="explore-block" aria-labelledby="explore-top">
        <h2 id="explore-top">{portal("top")}</h2>
        <div className="portal-top">
          {TOP_ITEMS.map((item) => (
            <Link key={item.key} href={item.href} className="portal-card">
              {label(item.key)}
            </Link>
          ))}
        </div>
      </section>

      <div className="explore-columns">
        <section className="explore-block" aria-labelledby="explore-learning">
          <h2 id="explore-learning">{t("learning")}</h2>
          <PortalCards items={LEARNING_ITEMS} label={label} />
        </section>

        <section className="explore-block" aria-labelledby="explore-quick">
          <h2 id="explore-quick">{t("quick")}</h2>
          <PortalCards items={QUICK_ITEMS} label={label} />
        </section>
      </div>
    </SocialShell>
  );
}
