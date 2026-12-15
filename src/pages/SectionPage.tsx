import { useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArticleFeedList } from '../components/ArticleFeedList';
import { EmptyState } from '../components/EmptyState';
import { FormatFilter } from '../components/FormatFilter';
import { SelectFilter } from '../components/SelectFilter';
import { FORMATS, type Section, isCoverageArea, isFormat, isLanguage } from '../domain/article';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useT } from '../i18n/language';
import type { PageScope } from '../resources/articleResource';
import { useArticleFeed, useFilterOptions } from '../resources/useArticle';

/** A section, or the Sverige page: every article with coverage area Sweden (FR3.1). */
export type SectionPageKey = Section | 'sverige';

type FilterName = 'format' | 'coverage' | 'topic' | 'language';

/** An unknown value in the address counts as no filter (FR3.7). */
function known<T extends string>(value: string | null, isKnown: (value: unknown) => value is T): T | undefined {
  return isKnown(value) ? value : undefined;
}

/**
 * A section page (FR8): published articles on the page's subject, newest first, 9 at a
 * time. The filters combine and live in the address, so a filtered view can be shared
 * and reached with the back button (FR3.3, FR3.5).
 */
export function SectionPage({ section }: { section: SectionPageKey }) {
  const t = useT();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const isSverige = section === 'sverige';
  const sectionName = t(`section.${section}`);

  const page: PageScope = isSverige ? { coverage: 'sverige' } : { section };
  const format = known(searchParams.get('format'), isFormat);
  const coverage = isSverige ? undefined : known(searchParams.get('coverage'), isCoverageArea);
  const topic = searchParams.get('topic') || undefined;
  const language = known(searchParams.get('language'), isLanguage);

  useDocumentMeta({
    title: `${sectionName} – Torgny`,
    description: t(`sectionDescription.${section}`),
    canonicalUrl: `${window.location.origin}/${section}`,
  });

  const feed = useArticleFeed({
    ...page,
    ...(format && { format }),
    ...(coverage && { coverage }),
    ...(topic && { topic }),
    ...(language && { language }),
  });
  // Without the options (still loading, or failed and logged) the list and the chosen filters still work.
  const options = useFilterOptions(page);
  const offered = options.state === 'ready' ? options.data : undefined;

  const select = (name: FilterName, value: string | undefined) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value);
    else next.delete(name);
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchParams({});
    // The button that was pressed goes away with the empty result.
    headingRef.current?.focus();
  };

  const showAll = { label: t('action.showAll'), onClick: clearFilters };
  let empty = (
    <EmptyState
      kicker={t('section.emptyKicker')}
      title={t('section.emptyTitleAll', { section: sectionName })}
      text={t('section.emptyTextAll')}
      action={{ label: t('action.showAll'), to: '/' }}
    />
  );
  if (coverage || topic || language) {
    empty = (
      <EmptyState
        kicker={t('filter.emptyKicker')}
        title={t('filter.emptyTitle', { section: sectionName })}
        text={t('filter.emptyText')}
        action={showAll}
      />
    );
  } else if (format) {
    empty = (
      <EmptyState
        kicker={t('section.emptyKicker')}
        title={t('section.emptyTitle', { format: t(`formatPlural.${format}`), section: sectionName })}
        text={t('section.emptyText', { format: t(`formatPlural.${format}`) })}
        action={showAll}
      />
    );
  }

  return (
    <div className="mx-auto max-w-page" data-testid={`section-page-${section}`}>
      <section className="flex flex-col gap-3.5 px-4 pt-10 pb-6 md:px-6 lg:px-18 lg:pt-14 lg:pb-8">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="m-0 text-display-sm font-black tracking-display lg:text-display"
          data-testid="section-title"
        >
          {sectionName}
          <span aria-hidden="true" className="text-accent">
            /
          </span>
        </h1>
        <p className="m-0 max-w-160 text-lg font-medium lg:text-xl">{t(`sectionDescription.${section}`)}</p>
        <div className="mt-3.5">
          <FormatFilter
            formats={FORMATS.filter((value) => value === format || offered?.formats.includes(value))}
            selected={format ?? 'all'}
            onSelect={(choice) => select('format', choice === 'all' ? undefined : choice)}
          />
        </div>
        <div className="mt-1 grid max-w-200 grid-cols-2 gap-x-2.5 gap-y-3.5 md:grid-cols-3" data-testid="select-filters">
          {!isSverige && (
            <SelectFilter
              label={t('filter.coverage')}
              allLabel={t('section.all')}
              options={offered?.coverageAreas ?? []}
              optionLabel={(value) => t(`coverage.${value}`)}
              value={coverage}
              onSelect={(value) => select('coverage', value)}
              testId="filter-coverage"
            />
          )}
          <SelectFilter
            label={t('filter.topic')}
            allLabel={t('section.all')}
            options={offered?.topics ?? []}
            optionLabel={(value) => value}
            value={topic}
            onSelect={(value) => select('topic', value)}
            testId="filter-topic"
          />
          <SelectFilter
            label={t('filter.language')}
            allLabel={t('section.all')}
            options={offered?.languages ?? []}
            optionLabel={(value) => t(`language.${value}`)}
            value={language}
            onSelect={(value) => select('language', value)}
            testId="filter-language"
          />
        </div>
      </section>
      <div className="px-4 pt-2 pb-16 md:px-6 lg:px-18">
        <ArticleFeedList feed={feed} leadFirst empty={empty} />
      </div>
    </div>
  );
}
