import { useT } from '../i18n/language';

export interface SkeletonProps {
  /** Number of card skeletons. */
  count?: number;
  /** Grid layout of the cards. */
  layout?: 'grid' | 'home';
}

function SkeletonCard() {
  return (
    <div className="flex flex-col gap-3.5" aria-hidden="true">
      <span className="block aspect-[4/3] w-full bg-border-soft" />
      <span className="block h-4.5 w-2/5 bg-border-soft" />
      <span className="block h-6.5 w-4/5 bg-border-soft" />
      <span className="block h-6.5 w-3/5 bg-border-soft" />
    </div>
  );
}

/** Loading placeholders the size of the cards they stand in for (FR8.5). */
export function Skeleton({ count = 3, layout = 'grid' }: SkeletonProps) {
  const t = useT();
  return (
    <div role="status" data-testid="skeleton">
      <span className="sr-only">{t('loading')}</span>
      <div
        className={
          layout === 'home'
            ? 'grid gap-4 lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)]'
            : 'grid gap-8 md:grid-cols-2 lg:grid-cols-3'
        }
      >
        {Array.from({ length: count }, (_, index) => (
          <SkeletonCard key={index} />
        ))}
      </div>
    </div>
  );
}
