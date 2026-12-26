import { useEffect, useRef, useState } from 'react';
import { READING_LIST_PATH } from '../app/navigation';
import { ArticleCard } from '../components/ArticleCard';
import { EmptyState } from '../components/EmptyState';
import { Skeleton } from '../components/Skeleton';
import { StatusMessage } from '../components/StatusMessage';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useT } from '../i18n/language';
import {
  type SavedEntry,
  findSaved,
  removeEntry,
  updateReadingList,
  useReadingList,
  withAnswer,
} from '../lib/readingList';
import { useSavedArticles } from '../resources/useArticle';

interface SavedArticlesProps {
  entries: SavedEntry[];
  /** Removes an entry; `next` is the button that gets focus, if there is one. */
  onRemove: (entry: SavedEntry, next: HTMLElement | undefined) => void;
}

/** What is saved, the latest first (US-0106 FR2.2). */
function SavedArticles({ entries, onRemove }: SavedArticlesProps) {
  const t = useT();
  const resource = useSavedArticles(entries);
  const listRef = useRef<HTMLUListElement>(null);
  const answer = resource.state === 'ready' ? resource.data : null;

  // Only a successful answer changes the list. What is shown below does not wait for it.
  useEffect(() => {
    if (answer) updateReadingList(answer);
  }, [answer]);

  if (resource.state === 'error') {
    return (
      <StatusMessage kind="error">
        <p className="m-0 mb-3 text-lg font-bold">{t('list.error')}</p>
        <button
          type="button"
          onClick={resource.reload}
          className="h-11 bg-ink px-4.5 text-base font-bold text-paper"
          data-testid="retry-button"
        >
          {t('action.retry')}
        </button>
      </StatusMessage>
    );
  }
  if (!answer) return <Skeleton count={Math.min(entries.length, 3)} />;

  const remove = (entry: SavedEntry, index: number) => {
    const buttons = listRef.current?.querySelectorAll<HTMLElement>(
      '[data-testid="reading-list-remove"]',
    );
    onRemove(entry, buttons?.[index + 1] ?? buttons?.[index - 1]);
  };

  return (
    <ul
      ref={listRef}
      className="m-0 grid list-none gap-8 p-0 md:grid-cols-2 lg:grid-cols-3"
      data-testid="reading-list"
    >
      {withAnswer(entries, answer).map((entry, index) => {
        const article = findSaved(entry, answer)?.article;
        return (
          <li
            key={entry.slug}
            className="flex min-w-0 flex-col gap-3"
            data-testid="reading-list-item"
          >
            {article ? (
              <ArticleCard article={article} headingLevel={2} />
            ) : (
              // The same whatever the reason (US-0106 FR4.2).
              <div
                className="flex flex-col gap-3 bg-surface-muted p-6"
                data-testid="reading-list-unavailable"
              >
                <h2 lang={entry.language} className="m-0 text-3xl font-black wrap-anywhere">
                  {entry.headline}
                </h2>
                <p className="m-0 text-md font-medium">{t('readingList.unavailable')}</p>
              </div>
            )}
            {/* Beside the card, which is a link and cannot hold a button. */}
            <button
              type="button"
              onClick={() => remove(entry, index)}
              className="h-11 self-start border-2 border-ink bg-paper px-4.5 text-base font-bold text-ink decoration-accent decoration-3 underline-offset-4 hover:underline"
              data-testid="reading-list-remove"
            >
              {t('readingList.remove')}
              <span lang={entry.language} className="sr-only">
                : {entry.headline}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Route `/laslista`: the articles that the reader has saved in this browser (US-0106 FR2, FR4). */
export function ReadingListPage() {
  const t = useT();
  const entries = useReadingList();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [announcement, setAnnouncement] = useState('');
  const [hasFailed, setHasFailed] = useState(false);
  useDocumentMeta({
    title: `${t('readingList.title')} – Torgny`,
    description: t('readingList.description'),
    canonicalUrl: `${window.location.origin}${READING_LIST_PATH}`,
    robots: 'noindex',
  });

  const remove = (entry: SavedEntry, next: HTMLElement | undefined) => {
    const isRemoved = removeEntry(entry);
    setHasFailed(!isRemoved);
    setAnnouncement(isRemoved ? t('readingList.removed', { headline: entry.headline }) : '');
    // The pressed button goes away with its article.
    if (isRemoved) (next ?? headingRef.current)?.focus();
  };

  return (
    <div
      className="mx-auto flex max-w-page flex-col gap-8 px-4 pt-10 pb-16 md:px-6 lg:px-18 lg:pt-14"
      data-testid="reading-list-page"
    >
      <header className="flex flex-col gap-3.5">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="m-0 text-display-sm font-black tracking-display lg:text-display"
          data-testid="reading-list-title"
        >
          {t('readingList.title')}
          <span aria-hidden="true" className="text-accent">
            /
          </span>
        </h1>
        <p className="m-0 max-w-160 text-lg font-medium lg:text-xl">
          {t('readingList.description')}
        </p>
        <p className="m-0 max-w-160 text-base font-medium" data-testid="reading-list-device">
          {t('readingList.device')}
        </p>
      </header>
      <p role="status" className="sr-only" data-testid="reading-list-announcement">
        {announcement}
      </p>
      {hasFailed && (
        <p role="alert" className="m-0 text-base font-semibold" data-testid="reading-list-error">
          {t('readingList.removeFailed')}
        </p>
      )}
      {entries.length === 0 ? (
        <EmptyState
          title={t('readingList.emptyTitle')}
          text={t('readingList.emptyText')}
          action={{ label: t('notFound.home'), to: '/' }}
        />
      ) : (
        <SavedArticles entries={entries} onRemove={remove} />
      )}
    </div>
  );
}
