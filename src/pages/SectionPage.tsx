import { useRef } from 'react';
import { ArticleFeedList } from '../components/ArticleFeedList';
import { ArticleFilters } from '../components/ArticleFilters';
import { EmptyState } from '../components/EmptyState';
import type { Section } from '../domain/article';
import { useArticleFilters } from '../hooks/useArticleFilters';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useT } from '../i18n/language';
import type { PageScope } from '../resources/articleResource';
import { useArticleFeed, useFilterOptions } from '../resources/useArticle';

/** A section, or the Sverige page: every article with coverage area Sweden (FR3.1). */
export type SectionPageKey = Section | 'sverige';

/**
 * A section page (FR8): published articles on the page's subject, newest first, 9 at a
 * time. The filters combine and live in the address, so a filtered view can be shared
 * and reached with the back button (FR3.3, FR3.5).
 */
export function SectionPage({ section }: { section: SectionPageKey }) {
  const t = useT();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isSverige = section === 'sverige';
  const sectionName = t(`section.${section}`);

  const page: PageScope = isSverige ? { coverage: 'sverige' } : { section };
  const filters = useArticleFilters({ fixedCoverage: isSverige });
  const { format, coverage, topic, language } = filters.chosen;

  useDocumentMeta({
    title: `${sectionName} – Torgny`,
    description: t(`sectionDescription.${section}`),
    canonicalUrl: `${window.location.origin}/${section}`,
  });

  const feed = useArticleFeed({ ...page, ...filters.chosen });
  // Without the options (still loading, or failed and logged) the list and the chosen filters still work.
  const options = useFilterOptions(page);

  const clearFilters = () => {
    filters.clear();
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
        <ArticleFilters filters={filters} options={options} showCoverage={!isSverige} />
      </section>
      <div className="px-4 pt-2 pb-16 md:px-6 lg:px-18">
        <ArticleFeedList feed={feed} leadFirst empty={empty} />
      </div>
    </div>
  );
}
