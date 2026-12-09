import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { FiLogOut } from "react-icons/fi";
import { signOut } from "@/app/actions/auth";
import { requireViewer } from "@/lib/auth";
import SettingsForm from "@/app/components/Social/SettingsForm";
import SocialShell from "@/app/components/Social/SocialShell";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social.settings" });
  return { title: t("title") };
}

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const viewer = await requireViewer(locale);
  const t = await getTranslations("Social.settings");

  return (
    <SocialShell viewer={viewer} showRail={false}>
      <section className="page-head">
        <div>
          <h1>{t("title")}</h1>
          <p className="muted">{t("subtitle")}</p>
        </div>
      </section>

      <SettingsForm viewer={viewer} />

      <section className="settings-session">
        <h2>{t("dangerZone")}</h2>
        <form action={signOut}>
          <input type="hidden" name="locale" value={locale} />
          <button type="submit" className="btn btn-danger">
            <FiLogOut aria-hidden="true" />
            {t("signOut")}
          </button>
        </form>
      </section>
    </SocialShell>
  );
}
