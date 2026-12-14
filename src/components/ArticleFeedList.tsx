import { type ReactNode, useEffect, useRef } from 'react';
import type { ArticleFeed } from '../resources/useArticle';
import { useT } from '../i18n/language';
import { ArticleCard } from './ArticleCard';
import { LoadMore } from './LoadMore';
import { Skeleton } from './Skeleton';
import { StatusMessage } from './StatusMessage';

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
 * artiklar" and focus on the first newly added card (FR8.3, FR8.5).
 */
export function ArticleFeedList({ feed, leadFirst = false, showContributor = true, empty }: ArticleFeedListProps) {
  const t = useT();
  const listRef = useRef<HTMLDivElement>(null);
  const focusIndex = useRef<number | null>(null);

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
      <div ref={listRef} className="flex animate-fade-in flex-col gap-10" data-testid="article-list">
        {leadFirst && first && <ArticleCard article={first} size="lead" headingLevel={2} showContributor={showContributor} priority />}
        {gridItems.length > 0 && (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {gridItems.map((article) => (
              <ArticleCard key={article.id} article={article} showContributor={showContributor} />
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
