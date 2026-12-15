import { FORMATS, type FilterOptions } from '../domain/article';
import type { ArticleFiltersState } from '../hooks/useArticleFilters';
import { useT } from '../i18n/language';
import type { ResourceHook } from '../resources/useArticle';
import { FormatFilter } from './FormatFilter';
import { SelectFilter } from './SelectFilter';

export interface ArticleFiltersProps {
  filters: ArticleFiltersState;
  /** What can be chosen. While it loads, or if it failed, the chosen filters are still shown. */
  options: ResourceHook<FilterOptions>;
  /** Left out on a page that is itself a coverage area (FR3.2). */
  showCoverage?: boolean;
}

/** The filters above an article list: format, coverage area, topic and language (FR3, FR2.6). */
export function ArticleFilters({ filters, options, showCoverage = true }: ArticleFiltersProps) {
  const t = useT();
  const { chosen, select } = filters;
  const offered = options.state === 'ready' ? options.data : undefined;

  return (
    <>
      <div className="mt-3.5">
        <FormatFilter
          formats={FORMATS.filter(
            (value) => value === chosen.format || offered?.formats.includes(value),
          )}
          selected={chosen.format ?? 'all'}
          onSelect={(choice) => select('format', choice === 'all' ? undefined : choice)}
        />
      </div>
      <div
        className="mt-1 grid max-w-200 grid-cols-2 gap-x-2.5 gap-y-3.5 md:grid-cols-3"
        data-testid="select-filters"
      >
        {showCoverage && (
          <SelectFilter
            label={t('filter.coverage')}
            allLabel={t('section.all')}
            options={offered?.coverageAreas ?? []}
            optionLabel={(value) => t(`coverage.${value}`)}
            value={chosen.coverage}
            onSelect={(value) => select('coverage', value)}
            testId="filter-coverage"
          />
        )}
        <SelectFilter
          label={t('filter.topic')}
          allLabel={t('section.all')}
          options={offered?.topics ?? []}
          optionLabel={(value) => value}
          value={chosen.topic}
          onSelect={(value) => select('topic', value)}
          testId="filter-topic"
        />
        <SelectFilter
          label={t('filter.language')}
          allLabel={t('section.all')}
          options={offered?.languages ?? []}
          optionLabel={(value) => t(`language.${value}`)}
          value={chosen.language}
          onSelect={(value) => select('language', value)}
          testId="filter-language"
        />
      </div>
    </>
  );
}
