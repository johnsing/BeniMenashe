"use client";

import { useState } from "react";
import { FiBookmark } from "react-icons/fi";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { toggleBookmarkAction } from "@/app/actions/social";

export default function BookmarkButton({
  postId,
  initialBookmarked,
  withLabel = false,
}: {
  postId: string;
  initialBookmarked: boolean;
  withLabel?: boolean;
}) {
  const t = useTranslations("Social.post");
  const router = useRouter();
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [pending, setPending] = useState(false);

  async function handleClick() {
    if (pending) return;
    setPending(true);
    try {
      const result = await toggleBookmarkAction(postId);
      if ("error" in result) {
        if (result.error === "authRequired") router.push("/login");
        return;
      }
      setBookmarked(result.bookmarked);
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      className={`action-btn${bookmarked ? " is-active" : ""}`}
      onClick={handleClick}
      aria-pressed={bookmarked}
      disabled={pending}
      title={bookmarked ? t("saved") : t("save")}
    >
      <FiBookmark aria-hidden="true" />
      {withLabel && <span>{bookmarked ? t("saved") : t("save")}</span>}
      {!withLabel && <span className="sr-only">{bookmarked ? t("saved") : t("save")}</span>}
    </button>
  );
}
