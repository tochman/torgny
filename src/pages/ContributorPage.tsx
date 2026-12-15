import { useParams } from 'react-router-dom';
import { ArticleFeedList } from '../components/ArticleFeedList';
import { ComingSoonControl } from '../components/ComingSoonControl';
import { ContentLabel } from '../components/ContentLabel';
import { StatusMessage } from '../components/StatusMessage';
import { TreatedImage } from '../components/TreatedImage';
import type { Contributor } from '../domain/article';
import { OG_LOCALES, useDocumentMeta } from '../hooks/useDocumentMeta';
import { useT } from '../i18n/language';
import { articleCount } from '../lib/text';
import { useArticleFeed, useContributor } from '../resources/useArticle';
import { NotFoundPage } from './NotFoundPage';

function Profile({ contributor }: { contributor: Contributor }) {
  const t = useT();
  const feed = useArticleFeed({ contributor: contributor.slug });
  useDocumentMeta({
    title: `${contributor.name} – Torgny`,
    description: contributor.bio,
    canonicalUrl: `${window.location.origin}/skribenter/${contributor.slug}`,
    ogLocale: OG_LOCALES[contributor.language],
  });

  return (
    <div className="mx-auto max-w-page" data-testid="contributor-page">
      <section className="grid bg-surface-muted md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:min-h-125 lg:grid-cols-[31.25rem_minmax(0,1fr)]">
        {contributor.portraitUrl && (
          <div className="aspect-square w-full">
            <TreatedImage src={contributor.portraitUrl} alt={contributor.portraitAlt} kind="portrait" priority />
          </div>
        )}
        <div className="flex flex-col gap-3.5 px-4 py-8 md:px-10 lg:px-18 lg:py-13">
          <ContentLabel>{t('label.contributor')}</ContentLabel>
          <h1 className="m-0 text-6xl font-black tracking-display md:text-display-sm" data-testid="contributor-name">
            {contributor.name}
          </h1>
          {/* Written in the contributor's language, whatever the interface language is (FR4.2). */}
          <span lang={contributor.language} className="text-xl font-bold">
            {contributor.role}
          </span>
          <p lang={contributor.language} className="m-0 max-w-160 text-lg font-medium">
            {contributor.bio}
          </p>
          {contributor.topics.length > 0 && (
            <ul aria-label={t('contributor.topics')} className="m-0 flex list-none flex-wrap gap-2 p-0">
              {contributor.topics.map((topic) => (
                <li key={topic} lang={contributor.language} className="border-2 border-ink px-2.5 py-1 text-sm font-bold">
                  {topic}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-4">
            <ComingSoonControl label={t('control.follow')} tone="light" testId="follow-coming-soon" />
            <span aria-hidden="true" className="h-7 w-0.5 bg-border" />
            <span className="text-md font-extrabold" data-testid="contributor-article-count">
              {articleCount(t, contributor.articleCount)}
            </span>
          </div>
        </div>
      </section>
      <section className="flex flex-col gap-7 px-4 pt-12 pb-16 md:px-6 lg:px-18">
        <h2 className="m-0 text-5xl font-black tracking-tight">
          {t('contributor.publishedBy', { name: contributor.name })}
        </h2>
        <ArticleFeedList
          feed={feed}
          showContributor={false}
          empty={<p className="m-0 text-lg">{t('contributor.noArticles', { name: contributor.name })}</p>}
        />
      </section>
    </div>
  );
}

/** Route `/skribenter/:slug` (FR9.1, FR9.3). */
export function ContributorPage() {
  const t = useT();
  const { slug = '' } = useParams<{ slug: string }>();
  const resource = useContributor(slug);

  if (resource.state === 'loading') {
    return (
      <div className="mx-auto max-w-page px-4 py-10">
        <StatusMessage kind="loading">{t('loading')}</StatusMessage>
      </div>
    );
  }
  if (resource.state === 'error') {
    if (resource.error === 'not_found') return <NotFoundPage />;
    return (
      <div className="mx-auto max-w-page px-4 py-10">
        <StatusMessage kind="error">
          <h1 className="m-0 mb-3 text-5xl font-black">{t('contributor.error')}</h1>
          <button
            type="button"
            onClick={resource.reload}
            className="h-11 bg-ink px-4.5 text-base font-bold text-paper"
            data-testid="retry-button"
          >
            {t('action.retry')}
          </button>
        </StatusMessage>
      </div>
    );
  }
  return <Profile contributor={resource.data} />;
}
