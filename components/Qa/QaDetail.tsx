"use client";

import type { CSSProperties, FormEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  FiArrowUp,
  FiEye,
  FiHelpCircle,
  FiMessageSquare,
  FiSend,
} from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import Avatar from "@/components/Avatar";
import { avatarHue, relativeTime } from "@/lib/format";
import {
  addQaAnswer,
  loadQaAnswers,
  recordQaView,
  refreshQa,
  toggleQaVote,
  useQa,
} from "@/lib/qa-store";

export default function QaDetail({ questionId }: { questionId: string }) {
  const t = useTranslations("Social.qa");
  const locale = useLocale();

  const {
    status,
    questions,
    votedQuestionIds,
    votingIds,
    answersByQuestion,
    answersStatus,
  } = useQa();

  const [answerName, setAnswerName] = useState("");
  const [answerBody, setAnswerBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const viewedQuestionId = useRef<string | null>(null);

  const question = questions.find((item) => item.id === questionId);
  const questionKey = question?.id;
  const answers = question ? (answersByQuestion[question.id] ?? []) : [];
  const answersState = question ? answersStatus[question.id] : undefined;
  const answerTotal = question?.answerCount ?? 0;
  const voted = votedQuestionIds.includes(questionId);
  const voting = votingIds.includes(questionId);

  useEffect(() => {
    if (!questionKey) return;
    void loadQaAnswers(questionKey);
  }, [questionKey]);

  useEffect(() => {
    if (!questionKey) return;
    if (viewedQuestionId.current === questionKey) return;

    viewedQuestionId.current = questionKey;
    void recordQaView(questionKey);
  }, [questionKey]);

  async function handleVote() {
    if (!question) return;
    setVoteError(null);
    const result = await toggleQaVote(question.id);
    if (!result.ok && result.reason === "error") {
      setVoteError(t("voteError"));
    }
  }

  async function handleAnswerSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question || submitting) return;

    const cleanBody = answerBody.trim();

    if (cleanBody.length < 2) {
      setError(t("detail.answerError"));
      return;
    }

    if (cleanBody.length > 4000) {
      setError(t("detail.answerTooLong"));
      return;
    }

    if (answerName.trim().length > 60) {
      setError(t("modal.nameError"));
      return;
    }

    setSubmitting(true);
    const result = await addQaAnswer(question.id, {
      body: cleanBody,
      author: answerName.trim() || t("anonymous"),
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(t("detail.answerSaveError"));
      return;
    }

    setAnswerBody("");
    setAnswerName("");
    setError(null);
  }

  if (status === "loading") {
    return (
      <div className="qa-detail-skeleton" role="status" aria-live="polite">
        <span className="sr-only">{t("detail.loading")}</span>
        <span
          className="qa-skeleton-line qa-skeleton-kicker"
          aria-hidden="true"
        />
        <span
          className="qa-skeleton-line qa-skeleton-title"
          aria-hidden="true"
        />
        <span className="qa-skeleton-line" aria-hidden="true" />
        <span className="qa-skeleton-line" aria-hidden="true" />
        <span
          className="qa-skeleton-line qa-skeleton-short"
          aria-hidden="true"
        />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="qa-empty qa-empty-detail">
        <span className="qa-empty-icon" aria-hidden="true">
          <FiHelpCircle />
        </span>
        <h1>{t("detail.loadErrorTitle")}</h1>
        <p>{t("detail.loadErrorBody")}</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void refreshQa()}
        >
          {t("retry")}
        </button>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="qa-empty qa-empty-detail">
        <span className="qa-empty-icon" aria-hidden="true">
          <FiHelpCircle />
        </span>
        <h1>{t("detail.notFoundTitle")}</h1>
        <p>{t("detail.notFoundBody")}</p>
        <Link href="/qa" className="btn btn-primary">
          {t("detail.browse")}
        </Link>
      </div>
    );
  }

  return (
    <article className="qa-detail">
      <nav className="crumbs" aria-label={t("detail.back")}>
        <Link href="/qa">{t("title")}</Link>
        <span aria-hidden="true">/</span>
        <span className="qa-crumb-current" dir="auto">
          {question.title}
        </span>
      </nav>

      <header className="qa-detail-head">
        {question.tags.length > 0 && (
          <div className="qa-card-tags">
            {question.tags.map((tag) => (
              <span
                key={tag}
                className="qa-tag-pill"
                dir="auto"
                style={{ "--tag-hue": avatarHue(tag) } as CSSProperties}
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <h1 dir="auto">{question.title}</h1>

        <div className="qa-detail-author">
          <Avatar
            name={question.author}
            username={question.author}
            size={40}
          />
          <div className="qa-detail-author-copy">
            <strong dir="auto">{question.author}</strong>
            <span className="muted">
              {relativeTime(question.createdAt, locale)}
            </span>
          </div>
          <span className="qa-detail-stat">
            <FiEye aria-hidden="true" />
            {t("views", { count: question.views })}
          </span>
        </div>
      </header>

      <div className="qa-detail-body" dir="auto">
        {question.body}
      </div>

      <div className="qa-detail-actions">
        <button
          type="button"
          className={`qa-vote qa-vote-wide${voted ? " is-voted" : ""}`}
          onClick={() => {
            void handleVote();
          }}
          disabled={voting}
          aria-busy={voting || undefined}
          aria-pressed={voted}
        >
          <FiArrowUp aria-hidden="true" />
          <span>{question.votes}</span>
          <span>{voted ? t("detail.upvoted") : t("detail.upvote")}</span>
        </button>

        <span className={`qa-state${answerTotal > 0 ? " is-answered" : ""}`}>
          {answerTotal > 0 ? t("answered") : t("unanswered")}
        </span>
      </div>

      {voteError && (
        <p className="form-error" role="alert">
          {voteError}
        </p>
      )}

      <section className="qa-answers" aria-labelledby="qa-answers-title">
        <div className="qa-section-head">
          <h2 id="qa-answers-title">
            <FiMessageSquare aria-hidden="true" />
            {t("detail.answersTitle")}
            <span className="muted">({answerTotal})</span>
          </h2>
          <p className="muted">{t("detail.answersSubtitle")}</p>
        </div>

        {answersState === "error" ? (
          <p className="qa-answers-empty muted" role="alert">
            {t("detail.answersLoadError")}{" "}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void loadQaAnswers(question.id, true)}
            >
              {t("retry")}
            </button>
          </p>
        ) : answersState !== "ready" ? (
          <p
            className="qa-answers-empty muted"
            role="status"
            aria-live="polite"
          >
            {t("detail.answersLoading")}
          </p>
        ) : answers.length === 0 ? (
          <p className="qa-answers-empty muted">{t("detail.noAnswers")}</p>
        ) : (
          <ol className="qa-answer-list">
            {answers.map((answer) => (
              <li key={answer.id} className="qa-answer">
                <Avatar
                  name={answer.author}
                  username={answer.author}
                  size={34}
                />
                <div className="qa-answer-body">
                  <div className="qa-answer-meta">
                    <strong dir="auto">{answer.author}</strong>
                    <span className="muted">
                      {relativeTime(answer.createdAt, locale)}
                    </span>
                  </div>
                  <p dir="auto">{answer.body}</p>
                </div>
              </li>
            ))}
          </ol>
        )}

        <div className="qa-answer-form-card">
          <h3>{t("detail.answerCta")}</h3>
          <p className="muted">{t("detail.answerHint")}</p>

          <form
            className="qa-answer-form"
            onSubmit={(event) => {
              void handleAnswerSubmit(event);
            }}
            noValidate
          >
            <label className="field">
              <span>{t("detail.answerName")}</span>
              <input
                className="input"
                type="text"
                value={answerName}
                onChange={(event) => {
                  setAnswerName(event.target.value);
                  if (error) setError(null);
                }}
                placeholder={t("detail.answerNamePlaceholder")}
                maxLength={60}
                autoComplete="name"
              />
              <span className="field-hint">{t("detail.answerNameHint")}</span>
            </label>

            <label className="field">
              <span>{t("detail.answerBody")}</span>
              <textarea
                className="input qa-dialog-textarea"
                value={answerBody}
                onChange={(event) => {
                  setAnswerBody(event.target.value);
                  if (error) setError(null);
                }}
                placeholder={t("detail.answerBodyPlaceholder")}
                rows={5}
                maxLength={4000}
                required
              />
            </label>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <div className="qa-answer-form-foot">
              <span className="muted">{t("detail.answerGuideline")}</span>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                <FiSend aria-hidden="true" />
                {submitting
                  ? t("detail.answerSubmitting")
                  : t("detail.answerSubmit")}
              </button>
            </div>
          </form>
        </div>
      </section>
    </article>
  );
}
