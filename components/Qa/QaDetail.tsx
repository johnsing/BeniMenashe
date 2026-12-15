"use client";

import type { CSSProperties } from "react";
import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  FiArrowUp,
  FiEye,
  FiHelpCircle,
  FiMessageSquare,
  FiSend,
} from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import { avatarHue, relativeTime } from "@/lib/format";
import {
  addQaAnswer,
  answerCount as countAnswers,
  getQaSnapshot,
  getServerQaSnapshot,
  subscribeToQa,
  toggleQaVote,
  type QaStore,
} from "@/lib/qa";
import { recordQaView } from "@/lib/qa-views-client";
import Avatar from "@/components/Social/Avatar";

const subscribeToClient = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export default function QaDetail({
  questionId,
  viewerName,
}: {
  questionId: string;
  viewerName: string | null;
}) {
  const t = useTranslations("Social.qa");
  const locale = useLocale();

  const snapshot = useSyncExternalStore(
    subscribeToQa,
    getQaSnapshot,
    getServerQaSnapshot,
  );
  const store = useMemo(() => JSON.parse(snapshot) as QaStore, [snapshot]);

  const mounted = useSyncExternalStore(
    subscribeToClient,
    getClientSnapshot,
    getServerSnapshot,
  );

  const [answerName, setAnswerName] = useState(viewerName ?? "");
  const [answerBody, setAnswerBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [viewCount, setViewCount] = useState<number | null>(null);

  const question = store.questions.find((item) => item.id === questionId);
  const answers = question ? (store.answers[question.id] ?? []) : [];
  const answerTotal = question ? countAnswers(store, question.id) : 0;
  const voted = store.votes.includes(questionId);

  const viewedQuestionId = question?.id ?? null;

  useEffect(() => {
    if (!mounted || !viewedQuestionId) return;

    let cancelled = false;
    recordQaView(viewedQuestionId).then((count) => {
      if (!cancelled && count !== null) setViewCount(count);
    });

    return () => {
      cancelled = true;
    };
  }, [mounted, viewedQuestionId]);

  function handleVote() {
    if (!question) return;
    toggleQaVote(question.id);
  }

  function handleAnswerSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!question) return;

    const cleanBody = answerBody.trim();

    if (cleanBody.length < 2) {
      setError(t("detail.answerError"));
      return;
    }

    if (cleanBody.length > 4000) {
      setError(t("detail.answerTooLong"));
      return;
    }

    if (!viewerName && answerName.trim().length > 60) {
      setError(t("modal.nameError"));
      return;
    }

    addQaAnswer(question.id, {
      body: cleanBody,
      author: viewerName || answerName.trim() || t("anonymous"),
    });

    setAnswerBody("");
    setAnswerName(viewerName ?? "");
    setError(null);
  }

  if (!mounted) {
    return (
      <div className="qa-detail-skeleton" role="status" aria-live="polite">
        <span className="sr-only">{t("detail.loading")}</span>
        <span className="qa-skeleton-line qa-skeleton-kicker" aria-hidden="true" />
        <span className="qa-skeleton-line qa-skeleton-title" aria-hidden="true" />
        <span className="qa-skeleton-line" aria-hidden="true" />
        <span className="qa-skeleton-line" aria-hidden="true" />
        <span className="qa-skeleton-line qa-skeleton-short" aria-hidden="true" />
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
            {t("views", { count: viewCount ?? question.views })}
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
          onClick={handleVote}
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

      <section className="qa-answers" aria-labelledby="qa-answers-title">
        <div className="qa-section-head">
          <h2 id="qa-answers-title">
            <FiMessageSquare aria-hidden="true" />
            {t("detail.answersTitle")}
            <span className="muted">({answerTotal})</span>
          </h2>
          <p className="muted">{t("detail.answersSubtitle")}</p>
        </div>

        {answers.length === 0 ? (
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
            onSubmit={handleAnswerSubmit}
            noValidate
          >
            {viewerName ? (
              <div className="qa-dialog-identity">
                <Avatar name={viewerName} username={viewerName} size={30} />
                <span>{t("modal.postingAs", { name: viewerName })}</span>
              </div>
            ) : (
              <label className="field">
                <span>{t("detail.answerName")}</span>
                <input
                  className="input"
                  type="text"
                  value={answerName}
                  onChange={(event) => setAnswerName(event.target.value)}
                  placeholder={t("detail.answerNamePlaceholder")}
                  maxLength={60}
                  autoComplete="name"
                />
                <span className="field-hint">{t("detail.answerNameHint")}</span>
              </label>
            )}

            <label className="field">
              <span>{t("detail.answerBody")}</span>
              <textarea
                className="input qa-dialog-textarea"
                value={answerBody}
                onChange={(event) => setAnswerBody(event.target.value)}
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
              <button type="submit" className="btn btn-primary">
                <FiSend aria-hidden="true" />
                {t("detail.answerSubmit")}
              </button>
            </div>
          </form>
        </div>
      </section>
    </article>
  );
}
