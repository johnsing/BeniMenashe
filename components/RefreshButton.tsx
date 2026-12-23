"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { FiRefreshCw } from "react-icons/fi";

export default function RefreshButton() {
  const router = useRouter();
  const t = useTranslations("Nav");
  const [isPending, startTransition] = useTransition();
  const [showSpinner, setShowSpinner] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const refreshing = isPending || showSpinner;

  function handleRefresh() {
    if (refreshing) return;

    setShowSpinner(true);
    startTransition(() => {
      router.refresh();
    });

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setShowSpinner(false);
      timerRef.current = null;
    }, 650);
  }

  return (
    <button
      type="button"
      className={`topbar-refresh${refreshing ? " is-refreshing" : ""}`}
      onClick={handleRefresh}
      aria-label={t("refresh")}
      title={t("refresh")}
      aria-busy={refreshing}
      disabled={refreshing}
    >
      <FiRefreshCw aria-hidden="true" />
    </button>
  );
}
