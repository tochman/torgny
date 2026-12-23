import { Link } from 'react-router-dom';
import type { ArticleSummary, OpposingPair } from '../../domain/article';
import { useLanguage } from '../../i18n/language';
import { CARD_HEADLINE_HOVER } from '../../lib/motion';
import { ContentLabel } from '../ContentLabel';
import { TreatedImage } from '../TreatedImage';

function Portrait({ article, className }: { article: ArticleSummary; className: string }) {
  const url = article.contributor?.portraitUrl;
  if (!url) return <span aria-hidden="true" className={`${className} bg-border-soft`} />;
  return (
    <span className={className}>
      <TreatedImage src={url} kind="portrait" />
    </span>
  );
}

function Side({ article, align }: { article: ArticleSummary; align: 'first' | 'second' }) {
  const { t, language } = useLanguage();
  const { origin } = article;
  // Each side names its own origin: sponsored as a label, the others in the byline (FR1.2, FR1.3).
  const byline = [
    article.contributor && t('article.by', { name: article.contributor.name }),
    (origin === 'contributor' || origin === 'external_analysis') && t(`origin.${origin}`),
    // Only when it is not the language the reader reads (US-0104 FR3.3).
    article.language !== language && t(`language.${article.language}`),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Link
      to={`/articles/${article.slug}`}
      lang={article.language}
      className={`group grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-3 px-3.5 py-3 no-underline lg:flex lg:flex-col lg:items-start lg:gap-2 lg:pt-11 lg:pb-3.5 ${
        align === 'first' ? 'lg:pr-2 lg:pl-4' : 'lg:pr-2 lg:pl-2.5'
      }`}
      data-testid={`opposing-${align}`}
    >
      <Portrait article={article} className="block h-22 w-18 lg:hidden" />
      <span className="flex flex-col gap-1 lg:h-full lg:gap-2">
        <strong className={`text-2xl font-black lg:text-2xl ${CARD_HEADLINE_HOVER}`}>
          {article.headline}
        </strong>
        {origin === 'sponsored' && (
          <span lang={language}>
            <ContentLabel variant="sponsored" testId="origin-label">
              {t('origin.sponsored')}
            </ContentLabel>
          </span>
        )}
        {byline && (
          <span
            lang={language}
            className="text-sm font-semibold text-text-meta lg:mt-auto lg:text-meta"
          >
            {byline}
          </span>
        )}
      </span>
    </Link>
  );
}

/** Opposing Views: the newest pair as two linked halves split by an orange diagonal (FR6.1, FR2.5). */
export function OpposingViewsCard({ pair }: { pair: OpposingPair }) {
  const { t } = useLanguage();
  return (
    <section
      aria-label={t('format.opposing_view')}
      className="mx-4 flex flex-col border-2 border-ink md:mx-0 lg:min-h-54 lg:overflow-hidden"
      data-testid="opposing-views-card"
    >
      <ContentLabel className="relative z-10 mx-3.5 mt-3 lg:mx-0 lg:mt-2.5 lg:ml-26 lg:px-2 lg:py-1.25">
        {t('format.opposing_view')}
      </ContentLabel>
      <div className="flex flex-col lg:-mt-9.25 lg:grid lg:grow lg:grid-cols-[5.5rem_minmax(0,1fr)_1.75rem_minmax(0,1fr)_4.5rem]">
        <Portrait article={pair.first} className="hidden lg:block" />
        <Side article={pair.first} align="first" />
        <span
          aria-hidden="true"
          className="mx-3.5 h-1.5 bg-accent lg:mx-0 lg:h-auto lg:[clip-path:polygon(70%_0,100%_0,30%_100%,0_100%)]"
        />
        <Side article={pair.second} align="second" />
        <Portrait article={pair.second} className="hidden lg:block" />
      </div>
    </section>
  );
}
