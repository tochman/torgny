import type { ReactNode } from 'react';
import type { ArticleSummary } from '../domain/article';
import { type DateStyle, useLanguage } from '../i18n/language';

export interface ArticleMetaProps {
  article: ArticleSummary;
  showContributor?: boolean;
  dateStyle?: DateStyle;
  showReadingTime?: boolean;
  showLanguage?: boolean;
  className?: string;
}

/**
 * The card metadata line, e.g. "Bart Ketling · 1 dec. · 8 min · Svenska", in the
 * interface language (FR5.1) while the card itself carries the article's language.
 */
export function ArticleMeta({
  article,
  showContributor = true,
  dateStyle = 'short',
  showReadingTime = true,
  showLanguage = true,
  className = '',
}: ArticleMetaProps) {
  const { t, language, formatDate } = useLanguage();
  const parts: { key: string; node: ReactNode }[] = [];
  // The author of an external analysis is its source (review FR4.5).
  const author = article.contributor?.name ?? article.sourceName;
  if (showContributor && author) parts.push({ key: 'by', node: author });
  parts.push({
    key: 'date',
    node: <time dateTime={article.publishedAt}>{formatDate(article.publishedAt, dateStyle)}</time>,
  });
  if (showReadingTime) {
    parts.push({
      key: 'time',
      node: (
        <>
          <span aria-hidden="true">◷ </span>
          {t('article.readingTimeShort', { minutes: article.readingMinutes })}
        </>
      ),
    });
  }
  if (showLanguage) parts.push({ key: 'lang', node: t(`language.${article.language}`) });

  return (
    <span lang={language} className={`text-meta font-semibold text-text-meta ${className}`} data-testid="article-meta">
      {parts.map((part, index) => (
        <span key={part.key}>
          {index > 0 && <span aria-hidden="true"> · </span>}
          {part.node}
        </span>
      ))}
    </span>
  );
}
