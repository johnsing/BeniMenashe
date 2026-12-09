import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getViewer } from "@/lib/auth";
import AuthForm from "@/app/components/Social/AuthForm";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social.auth" });
  return { title: t("signUp") };
}

export default async function SignupPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (await getViewer()) redirect({ href: "/", locale });

  const t = await getTranslations("Social.auth");

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>{t("signUpTitle")}</h1>
        <p className="muted">{t("signUpSubtitle")}</p>
        <AuthForm mode="signup" />
      </div>
    </main>
  );
}
