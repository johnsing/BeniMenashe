"use client";

import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { FiArrowUp, FiEye, FiMessageSquare } from "react-icons/fi";
import { Link } from "@/i18n/navigation";
import Avatar from "@/components/Avatar";
import { avatarHue, relativeTime } from "@/lib/format";
import type { QaQuestion } from "@/lib/qa";

export default function QaCard({
  question,
  answerCount,
  voted,
  voting = false,
  locale,
  onVote,
}: {
  question: QaQuestion;
  answerCount: number;
  voted: boolean;
  voting?: boolean;
  locale: string;
  onVote: (questionId: string) => void;
}) {
  const t = useTranslations("Social.qa");
  const answered = answerCount > 0;

  return (
    <article className={`qa-card${answered ? " is-answered" : ""}`}>
      <button
        type="button"
        className={`qa-vote${voted ? " is-voted" : ""}`}
        onClick={() => onVote(question.id)}
        disabled={voting}
        aria-busy={voting || undefined}
        aria-pressed={voted}
        aria-label={
          voted
            ? t("detail.upvoted")
            : t("detail.upvoteCount", { count: question.votes })
        }
        title={voted ? t("detail.upvoted") : t("detail.upvote")}
      >
        <FiArrowUp aria-hidden="true" />
        <span>{question.votes}</span>
      </button>

      <div className="qa-card-main">
        <div className="qa-card-author">
          <Avatar
            name={question.author}
            username={question.author}
            size={28}
          />
          <div className="qa-card-author-copy">
            <span className="qa-card-author-name" dir="auto">
              {question.author}
            </span>
            <span className="qa-card-date">
              {relativeTime(question.createdAt, locale)}
            </span>
          </div>
          <span className={`qa-state${answered ? " is-answered" : ""}`}>
            {answered ? t("answered") : t("unanswered")}
          </span>
        </div>

        <Link href={`/qa/${question.id}`} className="qa-card-title-link">
          <h2 className="qa-card-title" dir="auto">
            {question.title}
          </h2>
        </Link>

        <p className="qa-card-excerpt" dir="auto">
          {question.body}
        </p>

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

        <div className="qa-card-footer">
          <span className="qa-card-stat">
            <FiMessageSquare aria-hidden="true" />
            {t("answers", { count: answerCount })}
          </span>
          <span className="qa-card-stat">
            <FiEye aria-hidden="true" />
            {t("views", { count: question.views })}
          </span>
          <Link href={`/qa/${question.id}`} className="qa-card-more">
            {answered ? t("viewAnswers") : t("answerQuestion")}
          </Link>
        </div>
      </div>
    </article>
  );
}
