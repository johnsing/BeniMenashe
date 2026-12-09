import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireViewer } from "@/lib/auth";
import PostEditor from "@/app/components/Social/PostEditor";
import SocialShell from "@/app/components/Social/SocialShell";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social.editor" });
  return { title: t("newTitle") };
}

export default async function WritePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const viewer = await requireViewer(locale);

  return (
    <SocialShell viewer={viewer} showRail={false}>
      <PostEditor mode="create" />
    </SocialShell>
  );
}
