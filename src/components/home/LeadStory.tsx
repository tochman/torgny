import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import type { ArticleSummary } from '../../domain/article';
import { useLanguage } from '../../i18n/language';
import { CARD_HEADLINE_HOVER, revealParts, useReducedMotion } from '../../lib/motion';
import { ArticleLabels } from '../ArticleLabels';
import { TreatedImage } from '../TreatedImage';

/** The homepage lead story: the newest published analysis (FR6.1, FR6.2). Its headline is the page's h1. */
export function LeadStory({ article }: { article: ArticleSummary }) {
  const { t } = useLanguage();
  const reducedMotion = useReducedMotion();
  const contributor = article.contributor;

  return (
    <Link
      to={`/articles/${article.slug}`}
      lang={article.language}
      className="group relative flex flex-col bg-paper no-underline md:grid md:grid-cols-2 lg:block lg:min-h-150 lg:overflow-hidden"
      data-testid="lead-story"
    >
      {article.leadImageUrl && (
        <div className="aspect-[3/2] w-full md:order-2 md:aspect-auto md:h-full lg:absolute lg:inset-y-0 lg:right-0 lg:w-[44%]">
          <TreatedImage
            src={article.leadImageUrl}
            alt={article.leadImageAlt}
            priority
            sizes="(min-width: 768px) max(50vw, 800px), 100vw"
            objectPosition="50% 40%"
            motifKey={article.slug}
            fadeEdge="left-md"
          />
        </div>
      )}
      <div className="relative flex flex-col gap-3 px-4 pt-4.5 pb-2 md:gap-4.5 md:py-8 md:pr-6 md:pl-6 lg:h-full lg:w-[29.5rem] lg:pt-9 lg:pr-6 lg:pb-8 lg:pl-10">
        <ArticleLabels article={article} showOtherLanguage />
        <h1
          className={`m-0 text-lead-sm font-black tracking-headline lg:text-lead ${CARD_HEADLINE_HOVER}`}
          data-testid="lead-headline"
        >
          {revealParts(article.headline, reducedMotion).map((part, index) => (
            <Fragment key={index}>
              {index > 0 && ' '}
              <span className={part.className} style={part.style}>
                {part.text}
              </span>
            </Fragment>
          ))}
        </h1>
        <span aria-hidden="true" className="hidden h-1.5 w-14 bg-accent md:block" />
        {article.standfirst && (
          <p className="m-0 max-w-90 text-lg font-medium lg:text-xl">{article.standfirst}</p>
        )}
        <div className="flex items-center gap-2.5 md:mt-auto lg:gap-3.5">
          {contributor?.portraitUrl && (
            <span className="block h-11 w-11 shrink-0 overflow-hidden rounded-full lg:h-14 lg:w-14">
              <TreatedImage src={contributor.portraitUrl} kind="portrait" />
            </span>
          )}
          {contributor && (
            <span className="flex grow flex-col lg:grow-0">
              <strong className="text-base font-extrabold lg:text-lg">{contributor.name}</strong>
              <span className="text-sm font-medium text-text-muted lg:text-meta">
                {contributor.role}
              </span>
            </span>
          )}
          <span aria-hidden="true" className="mx-1 hidden h-9 w-0.5 bg-border lg:block" />
          <span className="text-sm font-semibold text-text-meta lg:text-meta">
            <span aria-hidden="true">◷ </span>
            {t('article.readingTime', { minutes: article.readingMinutes })}
          </span>
        </div>
      </div>
    </Link>
  );
}
