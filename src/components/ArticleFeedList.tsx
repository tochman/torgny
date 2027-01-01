import { type ReactNode, useEffect, useRef, useState } from 'react';
import type { ArticleFeed } from '../resources/useArticle';
import { useT } from '../i18n/language';
import { ArticleCard } from './ArticleCard';
import { LoadMore } from './LoadMore';
import { Skeleton } from './Skeleton';
import { StatusMessage } from './StatusMessage';

/** Lets the lead picture be painted before the others are fetched. */
const AFTER_LEAD_MS = 100;
/** The others never wait longer than this for it. */
const LONGEST_WAIT_MS = 3_000;

export interface ArticleFeedListProps {
  feed: ArticleFeed;
  /** Show the first article as a wide lead card (section pages). */
  leadFirst?: boolean;
  showContributor?: boolean;
  /** Rendered when the feed is ready and empty (FR8.4). */
  empty: ReactNode;
}

/**
 * A paged article list: skeleton while loading, cards that fade in, "Visa fler
 * artiklar" and focus on the first newly added card (FR8.3, FR8.5). The lead card does not fade
 * in: its picture is the page's main content and is shown as soon as it is there (NFR3).
 */
export function ArticleFeedList({ feed, leadFirst = false, showContributor = true, empty }: ArticleFeedListProps) {
  const t = useT();
  const listRef = useRef<HTMLDivElement>(null);
  const focusIndex = useRef<number | null>(null);

  // On a slow connection the pictures further down would otherwise delay the lead picture (NFR3).
  const [leadSettled, setLeadSettled] = useState(false);
  const [othersMayLoad, setOthersMayLoad] = useState(false);
  const waitsForLead =
    leadFirst && !othersMayLoad && feed.articles[0]?.leadImageUrl !== undefined;
  useEffect(() => {
    if (!waitsForLead) return;
    const timer = setTimeout(
      () => setOthersMayLoad(true),
      leadSettled ? AFTER_LEAD_MS : LONGEST_WAIT_MS,
    );
    return () => clearTimeout(timer);
  }, [waitsForLead, leadSettled]);

  useEffect(() => {
    const index = focusIndex.current;
    if (index === null || feed.isLoadingMore || feed.articles.length <= index) return;
    focusIndex.current = null;
    listRef.current?.querySelectorAll<HTMLElement>('[data-card]')[index]?.focus();
  }, [feed.articles.length, feed.isLoadingMore]);

  if (feed.state === 'loading') return <Skeleton count={3} />;

  if (feed.state === 'error') {
    return (
      <StatusMessage kind="error">
        <p className="m-0 mb-3 text-lg font-bold">{t('list.error')}</p>
        <button
          type="button"
          onClick={feed.reload}
          className="h-11 bg-ink px-4.5 text-base font-bold text-paper"
          data-testid="retry-button"
        >
          {t('action.retry')}
        </button>
      </StatusMessage>
    );
  }

  if (feed.articles.length === 0) return <>{empty}</>;

  const [first, ...rest] = feed.articles;
  const gridItems = leadFirst ? rest : feed.articles;

  return (
    <div className="flex flex-col gap-10">
      <div ref={listRef} className="flex flex-col gap-10" data-testid="article-list">
        {leadFirst && first && (
          <ArticleCard
            article={first}
            size="lead"
            headingLevel={2}
            showContributor={showContributor}
            priority
            onPictureSettled={() => setLeadSettled(true)}
          />
        )}
        {gridItems.length > 0 && (
          <div className="grid animate-fade-in gap-8 md:grid-cols-2 lg:grid-cols-3">
            {gridItems.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                showContributor={showContributor}
                holdPicture={waitsForLead}
              />
            ))}
          </div>
        )}
      </div>
      <LoadMore
        shown={feed.articles.length}
        total={feed.total}
        hasMore={feed.hasMore}
        isLoading={feed.isLoadingMore}
        failed={feed.loadMoreFailed}
        onLoadMore={() => {
          focusIndex.current = feed.articles.length;
          feed.loadMore();
        }}
      />
    </div>
  );
}
