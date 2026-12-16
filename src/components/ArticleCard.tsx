import { Link } from 'react-router-dom';
import type { ArticleSummary } from '../domain/article';
import { CARD_HEADLINE_HOVER, cardMotion, useReducedMotion } from '../lib/motion';
import { ArticleLabels } from './ArticleLabels';
import { ArticleMeta } from './ArticleMeta';
import { TreatedImage } from './TreatedImage';

export interface ArticleCardProps {
  article: ArticleSummary;
  /** `lead`: wide image beside the text (first item of a section); `medium`: grid card. */
  size?: 'lead' | 'medium';
  showContributor?: boolean;
  headingLevel?: 2 | 3;
  priority?: boolean;
}

/** A whole-card link with treated image, label, headline and metadata (FR6.5, FR8.1). */
export function ArticleCard({
  article,
  size = 'medium',
  showContributor = true,
  headingLevel = 3,
  priority = false,
}: ArticleCardProps) {
  const reducedMotion = useReducedMotion();
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const isLead = size === 'lead';

  return (
    <Link
      to={`/articles/${article.slug}`}
      lang={article.language}
      className={`${cardMotion(reducedMotion)} no-underline ${
        isLead
          ? 'grid items-center gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10'
          : 'flex flex-col gap-3 pb-1.5'
      }`}
      data-testid="article-card"
      data-card=""
    >
      {article.leadImageUrl && (
        <TreatedImage
          src={article.leadImageUrl}
          alt={article.leadImageAlt}
          ratio={isLead ? '16 / 10' : '4 / 3'}
          priority={priority}
          motifKey={article.slug}
        />
      )}
      <span className="flex flex-col gap-3">
        <ArticleLabels article={article} />
        {/* Breaks anywhere: one long word from a source must not widen the list (US-0704 NFR3). */}
        <Heading
          className={`m-0 font-black wrap-anywhere ${isLead ? 'text-4xl tracking-card lg:text-7xl' : 'text-3xl'} ${CARD_HEADLINE_HOVER}`}
          data-testid="article-card-headline"
        >
          {article.headline}
        </Heading>
        {isLead && article.standfirst && (
          <span className="text-lg font-medium wrap-anywhere">{article.standfirst}</span>
        )}
        <ArticleMeta article={article} showContributor={showContributor} />
      </span>
    </Link>
  );
}
