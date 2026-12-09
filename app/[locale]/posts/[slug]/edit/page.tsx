import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { requireViewer } from "@/lib/auth";
import { getPostBySlug } from "@/lib/community";
import PostEditor from "@/app/components/Social/PostEditor";
import SocialShell from "@/app/components/Social/SocialShell";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Social.editor" });
  return { title: t("editTitle") };
}

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const viewer = await requireViewer(locale);
  const post = getPostBySlug(slug, viewer.id);

  if (!post || post.author.id !== viewer.id) notFound();

  return (
    <SocialShell viewer={viewer} showRail={false}>
      <PostEditor
        mode="edit"
        postId={post.id}
        initialTitle={post.title}
        initialTags={post.tags.join(", ")}
        initialBody={post.body}
        cancelHref={`/posts/${post.slug}`}
      />
    </SocialShell>
  );
}
