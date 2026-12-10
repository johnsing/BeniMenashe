"use client";

import { useState } from "react";
import { FiCheck, FiShare2 } from "react-icons/fi";
import { useTranslations } from "next-intl";

export default function ShareButton() {
  const t = useTranslations("Social.post");
  const [copied, setCopied] = useState(false);

  async function handleClick() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button type="button" className="action-btn" onClick={handleClick}>
      {copied ? <FiCheck aria-hidden="true" /> : <FiShare2 aria-hidden="true" />}
      <span>{copied ? t("copied") : t("share")}</span>
    </button>
  );
}
