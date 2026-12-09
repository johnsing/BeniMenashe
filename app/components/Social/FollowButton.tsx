"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { toggleFollowAction } from "@/app/actions/social";

export default function FollowButton({
  username,
  initialFollowed,
  refreshOnChange = false,
  size = "md",
}: {
  username: string;
  initialFollowed: boolean;
  refreshOnChange?: boolean;
  size?: "sm" | "md";
}) {
  const t = useTranslations("Social.profile");
  const router = useRouter();
  const [followed, setFollowed] = useState(initialFollowed);
  const [pending, setPending] = useState(false);

  async function handleClick() {
    if (pending) return;
    setPending(true);
    try {
      const result = await toggleFollowAction(username);
      if ("error" in result) {
        if (result.error === "authRequired") router.push("/login");
        return;
      }
      setFollowed(result.followed);
      if (refreshOnChange) router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      className={`btn-follow${followed ? " is-following" : ""}${
        size === "sm" ? " btn-follow-sm" : ""
      }`}
      onClick={handleClick}
      aria-pressed={followed}
      disabled={pending}
    >
      {followed ? t("followingLabel") : t("follow")}
    </button>
  );
}
