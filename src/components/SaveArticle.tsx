import { useState } from 'react';
import { Link } from 'react-router-dom';
import { READING_LIST_PATH } from '../app/navigation';
import type { Article } from '../domain/article';
import { useT } from '../i18n/language';
import { isInList, removeEntry, saveEntry, toEntry, useReadingList } from '../lib/readingList';

/**
 * Saves the article in the reading list of this browser, and removes it with another press (US-0106 FR1).
 * It shows the same on both language versions (US-0106 FR3.3).
 */
export function SaveArticle({ article }: { article: Article }) {
  const t = useT();
  const entry = toEntry(article);
  const isSaved = isInList(useReadingList(), entry);
  const [outcome, setOutcome] = useState<'saved' | 'removed' | 'saveFailed' | 'removeFailed'>();

  const toggle = () => {
    if (isSaved) setOutcome(removeEntry(entry) ? 'removed' : 'removeFailed');
    else setOutcome(saveEntry(entry) ? 'saved' : 'saveFailed');
  };

  let status = '';
  if (isSaved) status = t('save.saved');
  else if (outcome === 'removed') status = t('save.removed');

  return (
    <div className="mx-auto max-w-reading px-4 pb-10 md:px-0" data-testid="save-article">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button
          type="button"
          aria-pressed={isSaved}
          onClick={toggle}
          className={`inline-flex min-h-11 items-center gap-2.5 border-2 border-ink px-4.5 text-base font-bold decoration-accent decoration-3 underline-offset-4 hover:underline ${
            isSaved ? 'bg-ink text-paper' : 'bg-paper text-ink'
          }`}
          data-testid="save-article-button"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill={isSaved ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="2.4"
            aria-hidden="true"
          >
            <path d="M6 3h12v18l-6-5-6 5z" />
          </svg>
          <span>
            {t('save.button')}
            <span lang={article.language} className="sr-only">
              : {article.headline}
            </span>
          </span>
        </button>
        {/* Always present, so that screen readers announce a change. */}
        <p role="status" className="m-0 text-base font-medium" data-testid="save-article-status">
          {status}
        </p>
        {isSaved && (
          <Link
            to={READING_LIST_PATH}
            className="py-2 text-base font-extrabold underline decoration-accent decoration-2 underline-offset-3"
            data-testid="save-article-list-link"
          >
            {t('save.toList')}
          </Link>
        )}
      </div>
      {/* Not after another tab has done what failed here. */}
      {outcome === (isSaved ? 'removeFailed' : 'saveFailed') && (
        <p
          role="alert"
          className="m-0 mt-3 text-base font-semibold"
          data-testid="save-article-error"
        >
          {t(isSaved ? 'readingList.removeFailed' : 'save.failed')}
        </p>
      )}
    </div>
  );
}
