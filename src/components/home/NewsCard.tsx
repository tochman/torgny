import { Link } from 'react-router-dom';
import type { ArticleSummary } from '../../domain/article';
import { useLanguage } from '../../i18n/language';
import { CARD_HEADLINE_HOVER, cardMotion, useReducedMotion } from '../../lib/motion';
import { ContentLabel } from '../ContentLabel';
import { TreatedImage } from '../TreatedImage';

/** Notis and EU-monitor cards (FR6.1): a text row with thumbnail on mobile, a tall card on desktop. */
export function NewsCard({ article, testId }: { article: ArticleSummary; testId: string }) {
  const { t, language, formatDate } = useLanguage();
  const reducedMotion = useReducedMotion();
  return (
    <Link
      to={`/articles/${article.slug}`}
      lang={article.language}
      className={`${cardMotion(reducedMotion)} relative mx-4 grid grid-cols-[minmax(0,1fr)_7rem] gap-3 border-b-2 border-border-soft py-3.5 no-underline md:mx-0 lg:h-78 lg:grid-cols-[minmax(0,1fr)_38%] lg:gap-0 lg:overflow-hidden lg:border-2 lg:py-0`}
      data-testid={testId}
    >
      {article.leadImageUrl && (
        <div className="order-2 h-34 w-28 lg:h-full lg:w-full">
          <TreatedImage
            src={article.leadImageUrl}
            alt={article.leadImageAlt}
            motifKey={article.slug}
            fadeEdge="left"
          />
        </div>
      )}
      <div className="relative flex min-w-0 flex-col gap-2 lg:h-full lg:gap-3 lg:px-5 lg:pt-5.5 lg:pb-5">
        <ContentLabel>{t(`format.${article.format}`)}</ContentLabel>
        <h3
          className={`m-0 text-2xl font-black tracking-tight hyphens-auto lg:text-ingress lg:leading-[1.04] ${CARD_HEADLINE_HOVER}`}
        >
          {article.headline}
        </h3>
        {article.standfirst && (
          <p className="m-0 hidden text-base font-medium hyphens-auto lg:line-clamp-4">
            {article.standfirst}
          </p>
        )}
        <span
          lang={language}
          className="text-sm font-semibold text-text-meta lg:mt-auto lg:text-meta"
        >
          <span aria-hidden="true">◷ </span>
          <time dateTime={article.publishedAt}>{formatDate(article.publishedAt, 'time')}</time>
        </span>
      </div>
    </Link>
  );
}
