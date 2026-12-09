"use client";

import { useState } from "react";
import { FiHeart } from "react-icons/fi";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { toggleReactionAction } from "@/app/actions/social";

export default function ReactionButton({
  postId,
  initialReacted,
  initialCount,
}: {
  postId: string;
  initialReacted: boolean;
  initialCount: number;
}) {
  const t = useTranslations("Social.post");
  const router = useRouter();
  const [reacted, setReacted] = useState(initialReacted);
  const [count, setCount] = useState(initialCount);
  const [pending, setPending] = useState(false);

  async function handleClick() {
    if (pending) return;
    setPending(true);
    try {
      const result = await toggleReactionAction(postId);
      if ("error" in result) {
        if (result.error === "authRequired") router.push("/login");
        return;
      }
      setReacted(result.reacted);
      setCount(result.count);
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      className={`action-btn${reacted ? " is-active" : ""}`}
      onClick={handleClick}
      aria-pressed={reacted}
      disabled={pending}
      title={t("reactions", { count })}
    >
      <FiHeart aria-hidden="true" />
      <span>{count}</span>
      <span className="sr-only">{reacted ? t("liked") : t("like")}</span>
    </button>
  );
}
