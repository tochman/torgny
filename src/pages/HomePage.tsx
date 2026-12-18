import { Skeleton } from '../components/Skeleton';
import { StatusMessage } from '../components/StatusMessage';
import { AdCard } from '../components/home/AdCard';
import { BigQuestionCard } from '../components/home/BigQuestionCard';
import { ContributorCard } from '../components/home/ContributorCard';
import { LeadStory } from '../components/home/LeadStory';
import { NewsCard } from '../components/home/NewsCard';
import { OpposingViewsCard } from '../components/home/OpposingViewsCard';
import type { HomeSlots } from '../domain/article';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useT } from '../i18n/language';
import { useHome } from '../resources/useArticle';

/**
 * The lower row has one column per card, so that it is always full width. Two per row on tablets,
 * where a last card on its own takes the whole row. Five cards are 3 + 2 on laptops, all in a row
 * above that. Written out in full: Tailwind only sees whole class names.
 */
const LOWER_COLUMNS: Record<number, string> = {
  1: 'lg:grid-cols-1',
  2: '',
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
  5: 'lg:grid-cols-6 lg:*:col-span-2 lg:[&>*:nth-last-child(-n+2)]:col-span-3 xl:grid-cols-5 xl:*:col-span-1 xl:[&>*:nth-last-child(-n+2)]:col-span-1',
};

function isEmpty(home: HomeSlots): boolean {
  return Object.values(home).every((slot) => slot === null);
}

/** The modules in mockup order; empty slots are left out and the grid closes up (FR6.1, FR6.3). */
function HomeModules({ home }: { home: HomeSlots }) {
  const t = useT();
  const hasAside = home.bigQuestion !== null || home.opposing !== null;
  const lower = [
    home.editorial && <NewsCard key="editorial" article={home.editorial} testId="editorial-card" />,
    home.notice && <NewsCard key="notice" article={home.notice} testId="notice-card" />,
    home.euMonitor && (
      <NewsCard key="eu-monitor" article={home.euMonitor} testId="eu-monitor-card" />
    ),
    home.contributor && <ContributorCard key="contributor" contributor={home.contributor} />,
    home.ad && <AdCard key="ad" ad={home.ad} />,
  ].filter(Boolean);

  return (
    <div
      className="mx-auto flex max-w-page flex-col gap-3 pb-4 md:gap-4 md:px-6 md:pt-4 md:pb-6"
      data-testid="home-modules"
    >
      {!home.lead && <h1 className="sr-only">{t('home.heading')}</h1>}
      {(home.lead || hasAside) && (
        <div
          className={`grid gap-3 md:gap-4 ${home.lead && hasAside ? 'lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)]' : ''}`}
        >
          {home.lead && <LeadStory article={home.lead} />}
          {hasAside && (
            <div className="flex flex-col gap-3 md:grid md:grid-cols-2 md:gap-4 lg:flex">
              {home.bigQuestion && <BigQuestionCard article={home.bigQuestion} />}
              {home.opposing && <OpposingViewsCard pair={home.opposing} />}
            </div>
          )}
        </div>
      )}
      {lower.length > 0 && (
        <div
          className={`flex flex-col gap-3 md:grid md:grid-cols-2 md:gap-4 md:max-lg:[&>*:last-child:nth-child(odd)]:col-span-2 ${LOWER_COLUMNS[lower.length]}`}
          data-testid="home-lower"
        >
          {lower}
        </div>
      )}
    </div>
  );
}

/** The homepage (FR6): every slot filled automatically with the newest item of its format. */
export function HomePage() {
  const t = useT();
  useDocumentMeta({
    title: t('home.title'),
    description: t('home.description'),
    canonicalUrl: `${window.location.origin}/`,
  });
  const resource = useHome();

  if (resource.state === 'loading') {
    return (
      <div className="mx-auto max-w-page px-4 py-4 md:px-6">
        <Skeleton count={2} layout="home" />
      </div>
    );
  }

  if (resource.state === 'error') {
    return (
      <div className="mx-auto max-w-page px-4 py-8 md:px-6">
        <h1 className="sr-only">{t('home.heading')}</h1>
        <StatusMessage kind="error">
          <p className="m-0 text-lg font-bold">{t('home.error')}</p>
          <button
            type="button"
            onClick={resource.reload}
            className="mt-3 h-11 bg-ink px-4.5 text-base font-bold text-paper"
            data-testid="retry-button"
          >
            {t('action.retry')}
          </button>
        </StatusMessage>
      </div>
    );
  }

  if (isEmpty(resource.data)) {
    return (
      <div className="mx-auto max-w-page px-4 py-8 md:px-6">
        <h1 className="m-0 mb-4 text-5xl font-black">{t('home.heading')}</h1>
        <p className="m-0 text-lg">{t('home.empty')}</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <HomeModules home={resource.data} />
    </div>
  );
}
