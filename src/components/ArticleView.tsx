import type { Article, Language } from '../domain/article';
import { OriginLabel } from './OriginLabel';

const LOCALES: Record<Language, string> = { sv: 'sv-SE', en: 'en-GB' };

const BYLINE_PREFIX: Record<Language, string> = { sv: 'Av', en: 'By' };

function formatPublicationDate(iso: string, language: Language): string {
  return new Intl.DateTimeFormat(LOCALES[language], {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Europe/Stockholm',
  }).format(new Date(iso));
}

function paragraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);
}

export interface ArticleViewProps {
  article: Article;
}

/** Presents one article (FR1.2–FR1.5). Optional parts render only when present. */
export function ArticleView({ article }: ArticleViewProps) {
  const { language } = article;

  return (
    <article className="article" lang={language} data-testid="article">
      <header>
        <OriginLabel origin={article.origin} language={language} />
        <h1 className="article__headline" data-testid="article-headline">
          {article.headline}
        </h1>
        {article.standfirst && (
          <p className="article__standfirst" data-testid="article-standfirst">
            {article.standfirst}
          </p>
        )}
        <p className="article__meta">
          <span className="article__byline" data-testid="article-byline">
            {BYLINE_PREFIX[language]} {article.authorName}
          </span>
          <time dateTime={article.publishedAt} data-testid="article-date">
            {formatPublicationDate(article.publishedAt, language)}
          </time>
          {article.topic && <span data-testid="article-topic">{article.topic}</span>}
        </p>
      </header>
      {article.leadImageUrl && (
        // No alt text is stored for lead images yet, so they are treated as decorative.
        <img
          className="article__lead-image"
          src={article.leadImageUrl}
          alt=""
          data-testid="article-lead-image"
        />
      )}
      <div className="article__body" data-testid="article-body">
        {paragraphs(article.body).map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
    </article>
  );
}
