"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  FiHelpCircle,
  FiMessageSquare,
  FiPlus,
  FiSearch,
  FiX,
} from "react-icons/fi";
import { useRouter } from "@/i18n/navigation";
import { avatarHue } from "@/lib/format";
import { refreshQa, toggleQaVote, useQa } from "@/lib/qa-store";
import AskQuestionDialog from "./AskQuestionDialog";
import QaCard from "./QaCard";

type QaTab = "latest" | "top" | "unanswered";

export default function QaBoard() {
  const t = useTranslations("Social.qa");
  const locale = useLocale();
  const router = useRouter();

  const {
    status,
    questions: allQuestions,
    votedQuestionIds,
    votingIds,
  } = useQa();

  const [tab, setTab] = useState<QaTab>("latest");
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [askOpen, setAskOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const question of allQuestions) {
      for (const questionTag of question.tags) {
        counts.set(questionTag, (counts.get(questionTag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10);
  }, [allQuestions]);

  const activeTag =
    tag && tagCounts.some(([candidate]) => candidate === tag) ? tag : null;

  const totalAnswers = useMemo(
    () => allQuestions.reduce((sum, question) => sum + question.answerCount, 0),
    [allQuestions],
  );

  const answeredCount = useMemo(
    () => allQuestions.filter((question) => question.answerCount > 0).length,
    [allQuestions],
  );

  const questions = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return allQuestions
      .filter((question) => !activeTag || question.tags.includes(activeTag))
      .filter(
        (question) =>
          !needle ||
          question.title.toLowerCase().includes(needle) ||
          question.body.toLowerCase().includes(needle) ||
          question.author.toLowerCase().includes(needle) ||
          question.tags.some((questionTag) =>
            questionTag.toLowerCase().includes(needle),
          ),
      )
      .filter(
        (question) => tab !== "unanswered" || question.answerCount === 0,
      )
      .sort((a, b) =>
        tab === "top"
          ? b.votes - a.votes || b.createdAt - a.createdAt
          : b.createdAt - a.createdAt,
      );
  }, [allQuestions, activeTag, query, tab]);

  const voted = new Set(votedQuestionIds);
  const hasFilters = Boolean(query.trim() || activeTag);

  function clearFilters() {
    setQuery("");
    setTag(null);
  }

  async function handleVote(questionId: string) {
    setActionError(null);
    const result = await toggleQaVote(questionId);
    if (!result.ok && result.reason === "error") {
      setActionError(t("voteError"));
    }
  }

  return (
    <>
      <section className="qa-hero">
        <div className="qa-hero-copy">
          <p className="qa-kicker">{t("kicker")}</p>
          <h1>{t("title")}</h1>
          <p className="qa-hero-sub">{t("subtitle")}</p>

          <div className="qa-hero-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setAskOpen(true)}
              disabled={status !== "ready"}
            >
              <FiPlus aria-hidden="true" />
              {t("ask")}
            </button>
          </div>

          <dl className="qa-stats">
            <div>
              <dt>{t("stats.questions")}</dt>
              <dd>{allQuestions.length}</dd>
            </div>
            <div>
              <dt>{t("stats.answers")}</dt>
              <dd>{totalAnswers}</dd>
            </div>
            <div>
              <dt>{t("stats.answered")}</dt>
              <dd>{answeredCount}</dd>
            </div>
          </dl>
        </div>

        <span className="qa-hero-mark" aria-hidden="true">
          שו״ת
        </span>
      </section>

      {status === "ready" && allQuestions.length > 0 && (
        <>
          <div className="qa-toolbar">
            <div className="qa-tabs" aria-label={t("tabsLabel")}>
              {(["latest", "top", "unanswered"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={tab === item}
                  className={`qa-tab${tab === item ? " is-active" : ""}`}
                  onClick={() => setTab(item)}
                >
                  {t(`tabs.${item}`)}
                </button>
              ))}
            </div>

            <div className="qa-search">
              <FiSearch className="qa-search-icon" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("searchPlaceholder")}
                aria-label={t("searchLabel")}
              />
              {query && (
                <button
                  type="button"
                  className="qa-search-clear"
                  onClick={() => setQuery("")}
                  aria-label={t("clearSearch")}
                >
                  <FiX aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {tagCounts.length > 0 && (
            <div className="qa-tag-row" aria-label={t("filterLabel")}>
              <button
                type="button"
                aria-pressed={activeTag === null}
                className={`qa-tag-filter${
                  activeTag === null ? " is-active" : ""
                }`}
                onClick={() => setTag(null)}
              >
                {t("allTags")}
              </button>
              {tagCounts.map(([tagName, count]) => (
                <button
                  key={tagName}
                  type="button"
                  aria-pressed={activeTag === tagName}
                  className={`qa-tag-filter${
                    activeTag === tagName ? " is-active" : ""
                  }`}
                  onClick={() => setTag(activeTag === tagName ? null : tagName)}
                >
                  <i
                    aria-hidden="true"
                    style={{ background: `hsl(${avatarHue(tagName)} 62% 46%)` }}
                  />
                  <span className="qa-tag-name" dir="auto">
                    {tagName}
                  </span>
                  <span className="qa-tag-count">{count}</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {status === "loading" ? (
        <div className="qa-empty" role="status" aria-live="polite">
          <span className="qa-empty-icon" aria-hidden="true">
            <FiMessageSquare />
          </span>
          <p>{t("loading")}</p>
        </div>
      ) : status === "error" ? (
        <div className="qa-empty">
          <span className="qa-empty-icon" aria-hidden="true">
            <FiMessageSquare />
          </span>
          <h2>{t("loadErrorTitle")}</h2>
          <p>{t("loadErrorBody")}</p>
          <button
            type="button"
            className="btn"
            onClick={() => void refreshQa()}
          >
            {t("retry")}
          </button>
        </div>
      ) : allQuestions.length === 0 ? (
        <div className="qa-empty">
          <span className="qa-empty-icon" aria-hidden="true">
            <FiMessageSquare />
          </span>
          <h2>{t("emptyTitle")}</h2>
          <p>{t("emptyBody")}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setAskOpen(true)}
          >
            <FiPlus aria-hidden="true" />
            {t("emptyCta")}
          </button>
        </div>
      ) : questions.length === 0 ? (
        <div className="qa-empty">
          <span className="qa-empty-icon" aria-hidden="true">
            <FiHelpCircle />
          </span>
          <h2>{t("noResultsTitle")}</h2>
          <p>{t("noResultsBody")}</p>
          {hasFilters && (
            <button type="button" className="btn" onClick={clearFilters}>
              {t("clearFilters")}
            </button>
          )}
        </div>
      ) : (
        <>
          {actionError && (
            <p className="form-error" role="alert">
              {actionError}
            </p>
          )}
          <div className="qa-list">
            {questions.map((question) => (
              <QaCard
                key={question.id}
                question={question}
                answerCount={question.answerCount}
                voted={voted.has(question.id)}
                voting={votingIds.includes(question.id)}
                locale={locale}
                onVote={(questionId) => {
                  void handleVote(questionId);
                }}
              />
            ))}
          </div>
        </>
      )}

      {askOpen && (
        <AskQuestionDialog
          onClose={() => setAskOpen(false)}
          anonymousLabel={t("anonymous")}
          onCreated={(question) => {
            setAskOpen(false);
            router.push(`/qa/${question.id}`);
          }}
        />
      )}
    </>
  );
}
