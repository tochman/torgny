import { Link } from 'react-router-dom';
import { Skeleton } from '../components/Skeleton';
import { StatusMessage } from '../components/StatusMessage';
import { TreatedImage } from '../components/TreatedImage';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useT } from '../i18n/language';
import { CARD_HEADLINE_HOVER, cardMotion, useReducedMotion } from '../lib/motion';
import { articleCount } from '../lib/text';
import { useContributors } from '../resources/useArticle';

/** Route `/skribenter`: every contributor, each linking to their profile (FR9.2). */
export function ContributorsPage() {
  const t = useT();
  const reducedMotion = useReducedMotion();
  const resource = useContributors();
  useDocumentMeta({
    title: `${t('contributors.title')} – Torgny`,
    description: t('contributors.description'),
    canonicalUrl: `${window.location.origin}/skribenter`,
  });

  return (
    <div className="mx-auto flex max-w-page flex-col gap-8 px-4 pt-10 pb-16 md:px-6 lg:px-18 lg:pt-14" data-testid="contributors-page">
      <header className="flex flex-col gap-3.5">
        <h1 className="m-0 text-display-sm font-black tracking-display lg:text-display">
          {t('contributors.title')}
          <span aria-hidden="true" className="text-accent">
            /
          </span>
        </h1>
        <p className="m-0 max-w-160 text-lg font-medium lg:text-xl">{t('contributors.description')}</p>
      </header>
      {resource.state === 'loading' && <Skeleton count={3} />}
      {resource.state === 'error' && (
        <StatusMessage kind="error">
          <p className="m-0 mb-3 text-lg font-bold">{t('contributors.error')}</p>
          <button
            type="button"
            onClick={resource.reload}
            className="h-11 bg-ink px-4.5 text-base font-bold text-paper"
            data-testid="retry-button"
          >
            {t('action.retry')}
          </button>
        </StatusMessage>
      )}
      {resource.state === 'ready' && resource.data.length === 0 && <p className="m-0 text-lg">{t('contributors.empty')}</p>}
      {resource.state === 'ready' && resource.data.length > 0 && (
        <ul className="m-0 grid list-none gap-8 p-0 md:grid-cols-2 lg:grid-cols-3" data-testid="contributor-list">
          {resource.data.map((contributor) => (
            <li key={contributor.slug}>
              <Link
                to={`/skribenter/${contributor.slug}`}
                className={`${cardMotion(reducedMotion)} grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-4 no-underline`}
                data-testid="contributor-list-link"
              >
                <span className="block h-24 w-24 bg-surface-muted">
                  {contributor.portraitUrl && <TreatedImage src={contributor.portraitUrl} kind="portrait" />}
                </span>
                <span className="flex flex-col gap-1">
                  <strong className={`text-3xl font-black ${CARD_HEADLINE_HOVER}`}>{contributor.name}</strong>
                  <span className="text-meta font-medium text-text-muted">{contributor.role}</span>
                  <span className="text-meta font-semibold text-text-meta">
                    {articleCount(t, contributor.articleCount)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
