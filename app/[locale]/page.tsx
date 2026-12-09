import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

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

export default async function HomePage() {
  const t = await getTranslations("Portal");
  const label = (key: string) => t(key);

  return (
    <main className="portal">
      <div className="portal-container">
        <h1 className="sr-only">{t("title")}</h1>

        <section aria-labelledby="portal-top">
          <h2 id="portal-top" className="sr-only">
            {t("top")}
          </h2>
          <div className="portal-top">
            {TOP_ITEMS.map((item) => (
              <Link key={item.key} href={item.href} className="portal-card">
                {label(item.key)}
              </Link>
            ))}
          </div>
        </section>

        <div className="portal-columns">
          <section aria-labelledby="portal-learning">
            <h2 id="portal-learning" className="sr-only">
              {t("learning")}
            </h2>
            <PortalCards items={LEARNING_ITEMS} label={label} />
          </section>

          <section aria-labelledby="portal-quick">
            <h2 id="portal-quick" className="sr-only">
              {t("quick")}
            </h2>
            <PortalCards items={QUICK_ITEMS} label={label} />
          </section>
        </div>
      </div>
    </main>
  );
}
