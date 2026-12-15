import { useRef } from 'react';
import type { Article } from '../domain/article';
import { useNearScreen } from '../hooks/useNearScreen';
import { useT } from '../i18n/language';
import { useRelated } from '../resources/useArticle';
import { ArticleCard } from './ArticleCard';
import { ContributorLink } from './ContributorLink';

const HEADING = 'm-0 text-5xl font-black tracking-tight';

interface RelatedContentProps {
  article: Pick<Article, 'slug' | 'topic'>;
}

/**
 * Where to go on from an article (FR1): up to three articles and up to three contributors.
 * It is loaded when the reader nears the end of the article, so it never competes with the
 * article's own image (NFR3).
 */
export function RelatedContent({ article }: RelatedContentProps) {
  const endOfArticle = useRef<HTMLDivElement>(null);
  const isNear = useNearScreen(endOfArticle);
  return <div ref={endOfArticle}>{isNear && <LoadedContent article={article} />}</div>;
}

/**
 * It has its own request and takes no space until there is something to show, so the
 * article never waits for it and never fails because of it (FR1.6).
 */
function LoadedContent({ article }: RelatedContentProps) {
  const t = useT();
  const related = useRelated(article.slug);
  // Loading, or failed (the resource has logged it): the article stands on its own.
  if (related.state !== 'ready') return null;
  const { articles, contributors } = related.data;
  if (articles.length === 0 && contributors.length === 0) return null;

  return (
    <div
      className="mx-auto flex max-w-page flex-col gap-12 px-4 pt-4 pb-16 md:px-6 lg:px-18"
      data-testid="related-content"
    >
      {articles.length > 0 && (
        <section
          aria-labelledby="related-articles"
          className="flex flex-col gap-7 border-t-2 border-border-soft pt-10"
        >
          <h2 id="related-articles" className={HEADING}>
            {t('related.title')}
          </h2>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((item) => (
              <ArticleCard key={item.id} article={item} />
            ))}
          </div>
        </section>
      )}
      {contributors.length > 0 && article.topic && (
        <section
          aria-labelledby="related-contributors"
          className="flex flex-col gap-7 border-t-2 border-border-soft pt-10"
        >
          <h2 id="related-contributors" className={HEADING}>
            {t('related.contributors', { topic: article.topic })}
          </h2>
          <ul className="m-0 grid list-none gap-8 p-0 md:grid-cols-2 lg:grid-cols-3">
            {contributors.map((contributor) => (
              <li key={contributor.slug}>
                <ContributorLink contributor={contributor} testId="related-contributor" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
