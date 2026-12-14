import { useParams } from 'react-router-dom';
import { ArticleView } from '../components/ArticleView';
import { StatusMessage } from '../components/StatusMessage';
import type { Article, Language } from '../domain/article';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useArticle } from '../resources/useArticle';
import { NotFoundPage } from './NotFoundPage';

const OG_LOCALES: Record<Language, string> = { sv: 'sv_SE', en: 'en_GB' };
const DESCRIPTION_MAX = 160;

function describe(article: Article): string {
  const source = article.standfirst ?? article.body;
  const text = source.replace(/\s+/g, ' ').trim();
  return text.length <= DESCRIPTION_MAX ? text : `${text.slice(0, DESCRIPTION_MAX - 1).trimEnd()}…`;
}

function ArticleWithMeta({ article }: { article: Article }) {
  useDocumentMeta({
    title: `${article.headline} – Torgny`,
    lang: article.language,
    description: describe(article),
    canonicalUrl: `${window.location.origin}/articles/${article.slug}`,
    ogLocale: OG_LOCALES[article.language],
  });
  return <ArticleView article={article} />;
}

/** Route `/articles/:slug` (FR1.1). */
export function ArticlePage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const resource = useArticle(slug);

  if (resource.state === 'loading') {
    return (
      <div className="content">
        <StatusMessage kind="loading">Laddar artikeln…</StatusMessage>
      </div>
    );
  }

  if (resource.state === 'error') {
    if (resource.error === 'not_found') {
      return <NotFoundPage />;
    }
    return (
      <div className="content">
        <StatusMessage kind="error">
          <h1 className="page-title">Artikeln kunde inte visas</h1>
          <p>Något gick fel när artikeln skulle hämtas. Försök igen om en stund.</p>
          <button type="button" onClick={resource.reload} data-testid="retry-button">
            Försök igen
          </button>
        </StatusMessage>
      </div>
    );
  }

  return (
    <div className="content">
      <ArticleWithMeta article={resource.data} />
    </div>
  );
}
