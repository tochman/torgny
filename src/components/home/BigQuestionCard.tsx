import { Link } from 'react-router-dom';
import type { ArticleSummary } from '../../domain/article';
import { useLanguage } from '../../i18n/language';
import { CARD_HEADLINE_HOVER, cardMotion, useReducedMotion } from '../../lib/motion';
import { ContentLabel } from '../ContentLabel';
import { TreatedImage } from '../TreatedImage';

/** The Big Question on warm white (FR6.1). */
export function BigQuestionCard({ article }: { article: ArticleSummary }) {
  const { t } = useLanguage();
  const reducedMotion = useReducedMotion();
  return (
    <Link
      to={`/articles/${article.slug}`}
      lang={article.language}
      className={`${cardMotion(reducedMotion)} relative flex flex-col bg-surface-muted no-underline lg:grid lg:h-92 lg:grid-cols-[minmax(0,1fr)_42%] lg:overflow-hidden`}
      data-testid="big-question-card"
    >
      {article.leadImageUrl && (
        <div className="h-50 w-full lg:order-2 lg:h-full">
          <TreatedImage
            src={article.leadImageUrl}
            alt={article.leadImageAlt}
            objectPosition="70% 50%"
            eager
            motifKey={article.slug}
            fadeEdge="left-lg"
          />
        </div>
      )}
      <div className="relative flex min-w-0 flex-col gap-2.5 px-4 pt-4 pb-5 lg:order-1 lg:gap-3.5 lg:pt-7 lg:pr-5 lg:pb-6 lg:pl-7">
        <ContentLabel>{t('format.big_question')}</ContentLabel>
        <h2
          className={`m-0 text-4xl font-black tracking-card hyphens-auto lg:text-6xl ${CARD_HEADLINE_HOVER}`}
        >
          {article.headline}
        </h2>
        <span aria-hidden="true" className="hidden h-1.25 w-11 bg-accent lg:block" />
        {article.standfirst && (
          <p className="m-0 text-base font-medium lg:line-clamp-3 lg:text-md">
            {article.standfirst}
          </p>
        )}
      </div>
    </Link>
  );
}
