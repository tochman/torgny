import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArticleFeedList } from '../components/ArticleFeedList';
import { ArticleFilters } from '../components/ArticleFilters';
import { ContributorLink } from '../components/ContributorLink';
import { EmptyState } from '../components/EmptyState';
import { SearchForm } from '../components/SearchForm';
import { Skeleton } from '../components/Skeleton';
import { cleanSearchText, isSearchable } from '../domain/article';
import { useArticleFilters } from '../hooks/useArticleFilters';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useT } from '../i18n/language';
import { useArticleFeed, useContributorSearch, useFilterOptions } from '../resources/useArticle';

const HEADING = 'm-0 text-5xl font-black tracking-tight';

/** The filters and hits for a text that can be searched for (FR2.2–FR2.9). */
function SearchResults({ text, onFiltersCleared }: { text: string; onFiltersCleared: () => void }) {
  const t = useT();
  const filters = useArticleFilters();
  const options = useFilterOptions({});
  const feed = useArticleFeed({ q: text, ...filters.chosen });
  const contributorSearch = useContributorSearch(text);

  // Contributors and articles appear together, so the list never jumps. After that, a
  // filter only reloads the articles: it does not affect the contributors (FR2.6).
  const [shownFor, setShownFor] = useState<string>();
  if (shownFor !== text && feed.state !== 'loading' && contributorSearch.state !== 'loading') {
    setShownFor(text);
  }
  const isShown = shownFor === text;
  // If the contributor search failed (and is logged), the articles are still shown.
  const contributors = contributorSearch.state === 'ready' ? contributorSearch.data : [];

  const isFiltered = Object.keys(filters.chosen).length > 0;
  const isEmpty = feed.state === 'ready' && feed.total === 0;
  const nothingFound = isEmpty && contributorSearch.state === 'ready' && contributors.length === 0;
  const emptyTitle = t(nothingFound ? 'search.emptyTitle' : 'search.emptyArticlesTitle', { text });
  let status = '';
  if (isShown && isEmpty) status = emptyTitle;
  else if (isShown && feed.state === 'ready') {
    status = t(feed.total === 1 ? 'search.count.one' : 'search.count.other', {
      count: feed.total,
      text,
    });
  }

  return (
    <>
      <div className="flex flex-col gap-3.5 px-4 pb-6 md:px-6 lg:px-18 lg:pb-8">
        <ArticleFilters filters={filters} options={options} />
        {/* Always present, so that screen readers announce a new number of hits (NFR1). */}
        <p
          role="status"
          className={isEmpty ? 'sr-only' : 'm-0 mt-2 min-h-6 text-md font-bold wrap-anywhere'}
          data-testid="search-count"
        >
          {status}
        </p>
      </div>
      <div className="flex flex-col gap-12 px-4 pt-2 pb-16 md:px-6 lg:px-18">
        {!isShown && <Skeleton count={3} />}
        {isShown && contributors.length > 0 && (
          <section aria-labelledby="search-contributors" className="flex flex-col gap-7">
            <h2 id="search-contributors" className={HEADING}>
              {t('contributors.title')}
            </h2>
            <ul className="m-0 grid list-none gap-8 p-0 md:grid-cols-2 lg:grid-cols-3">
              {contributors.map((contributor) => (
                <li key={contributor.slug}>
                  <ContributorLink contributor={contributor} testId="search-contributor" />
                </li>
              ))}
            </ul>
          </section>
        )}
        {isShown && (
          <section aria-labelledby="search-articles" className="flex flex-col gap-7">
            <h2 id="search-articles" className={HEADING}>
              {t('search.articles')}
            </h2>
            <ArticleFeedList
              feed={feed}
              empty={
                <EmptyState
                  title={emptyTitle}
                  text={t(isFiltered ? 'search.emptyFilteredText' : 'search.emptyText')}
                  action={
                    isFiltered
                      ? {
                          label: t('action.clearFilters'),
                          onClick: () => {
                            filters.clear();
                            onFiltersCleared();
                          },
                        }
                      : undefined
                  }
                />
              }
            />
          </section>
        )}
      </div>
    </>
  );
}

/**
 * Route `/sok` (US-0502): searches articles and contributors. The text and the filters live
 * in the address, so a search can be shared, reloaded and reached with the back button (FR2.7).
 */
export function SearchPage() {
  const t = useT();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const searched = searchParams.get('q');
  const text = cleanSearchText(searched ?? '');
  useDocumentMeta({
    title: `${t('search.title')} – Torgny`,
    description: t('search.description'),
    canonicalUrl: `${window.location.origin}/sok`,
  });

  const search = (next: string) => {
    const params = new URLSearchParams(searchParams);
    params.set('q', next);
    // The same search again is no new step for the back button.
    setSearchParams(params, { replace: next === searched });
  };

  return (
    <div className="mx-auto max-w-page" data-testid="search-page">
      <div className="flex flex-col gap-3.5 px-4 pt-10 pb-3.5 md:px-6 lg:px-18 lg:pt-14">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="m-0 text-display-sm font-black tracking-display lg:text-display"
          data-testid="search-title"
        >
          {t('search.title')}
          <span aria-hidden="true" className="text-accent">
            /
          </span>
        </h1>
        <SearchForm searched={searched} onSearch={search} />
      </div>
      {isSearchable(text) && (
        // The button that was pressed goes away with the empty result.
        <SearchResults text={text} onFiltersCleared={() => headingRef.current?.focus()} />
      )}
    </div>
  );
}
