import { useT } from '../i18n/language';

export interface LoadMoreProps {
  shown: number;
  total: number;
  hasMore: boolean;
  isLoading: boolean;
  failed: boolean;
  onLoadMore: () => void;
}

/**
 * "Visa fler artiklar" (FR8.3): adds the next page, disappears when everything is
 * shown, and announces how many articles are shown in a polite live region.
 */
export function LoadMore({ shown, total, hasMore, isLoading, failed, onLoadMore }: LoadMoreProps) {
  const t = useT();
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="sr-only" role="status" aria-live="polite" data-testid="list-count">
        {t('list.shown', { shown, total })}
      </p>
      {failed && (
        <p role="alert" className="m-0 text-base font-semibold" data-testid="load-more-error">
          {t('list.loadMoreError')}
        </p>
      )}
      {hasMore && (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={isLoading}
          aria-busy={isLoading}
          className="h-13 w-full border-3 border-ink bg-paper px-7 text-md font-extrabold text-ink hover:underline decoration-accent decoration-3 underline-offset-4 sm:w-auto"
          data-testid="load-more"
        >
          {isLoading ? t('list.loadingMore') : failed ? t('action.retry') : t('list.loadMore')}
        </button>
      )}
    </div>
  );
}
