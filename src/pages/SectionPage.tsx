import { useSearchParams } from 'react-router-dom';
import { ArticleFeedList } from '../components/ArticleFeedList';
import { EmptyState } from '../components/EmptyState';
import { type FormatChoice, FormatFilter } from '../components/FormatFilter';
import { FORMATS, type Section, isFormat } from '../domain/article';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useT } from '../i18n/language';
import { useArticleFeed } from '../resources/useArticle';

/**
 * A section page (FR8): published articles tagged with the section, newest first,
 * 9 at a time, filtered by format through `?format=` so a filtered view can be shared.
 */
export function SectionPage({ section }: { section: Section }) {
  const t = useT();
  const [searchParams, setSearchParams] = useSearchParams();
  const formatParam = searchParams.get('format');
  const selected: FormatChoice = isFormat(formatParam) ? formatParam : 'all';
  const sectionName = t(`section.${section}`);

  useDocumentMeta({
    title: `${sectionName} – Torgny`,
    description: t(`sectionDescription.${section}`),
    canonicalUrl: `${window.location.origin}/${section}`,
  });

  const feed = useArticleFeed(selected === 'all' ? { section } : { section, format: selected });

  const select = (choice: FormatChoice) => {
    setSearchParams(choice === 'all' ? {} : { format: choice }, { replace: false });
  };

  const empty =
    selected === 'all' ? (
      <EmptyState
        kicker={t('section.emptyKicker')}
        title={t('section.emptyTitleAll', { section: sectionName })}
        text={t('section.emptyTextAll')}
        action={{ label: t('action.showAll'), to: '/' }}
      />
    ) : (
      <EmptyState
        kicker={t('section.emptyKicker')}
        title={t('section.emptyTitle', { format: t(`formatPlural.${selected}`), section: sectionName })}
        text={t('section.emptyText', { format: t(`formatPlural.${selected}`) })}
        action={{ label: t('action.showAll'), onClick: () => select('all') }}
      />
    );

  return (
    <div className="mx-auto max-w-page" data-testid={`section-page-${section}`}>
      <section className="flex flex-col gap-3.5 px-4 pt-10 pb-6 md:px-6 lg:px-18 lg:pt-14 lg:pb-8">
        <h1 className="m-0 text-display-sm font-black tracking-display lg:text-display" data-testid="section-title">
          {sectionName}
          <span aria-hidden="true" className="text-accent">
            /
          </span>
        </h1>
        <p className="m-0 max-w-160 text-lg font-medium lg:text-xl">{t(`sectionDescription.${section}`)}</p>
        <div className="mt-3.5">
          <FormatFilter formats={FORMATS} selected={selected} onSelect={select} />
        </div>
      </section>
      <div className="px-4 pt-2 pb-16 md:px-6 lg:px-18">
        <ArticleFeedList feed={feed} leadFirst empty={empty} />
      </div>
    </div>
  );
}
