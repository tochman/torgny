import { useParams } from 'react-router-dom';
import { ArticleView } from '../components/ArticleView';
import { RelatedContent } from '../components/RelatedContent';
import { StatusMessage } from '../components/StatusMessage';
import { plainAnalysisText } from '../domain/analysisText';
import type { Article } from '../domain/article';
import { plainText } from '../domain/articleBody';
import { OG_LOCALES, useDocumentMeta } from '../hooks/useDocumentMeta';
import { useT } from '../i18n/language';
import { useArticle } from '../resources/useArticle';
import { NotFoundPage } from './NotFoundPage';

const DESCRIPTION_MAX = 160;

function describe(article: Article): string {
  const words = article.provenance?.analysis ? plainAnalysisText : plainText;
  const source = article.standfirst ?? words(article.body);
  const text = source.replace(/\s+/g, ' ').trim();
  return text.length <= DESCRIPTION_MAX ? text : `${text.slice(0, DESCRIPTION_MAX - 1).trimEnd()}…`;
}

function ArticleWithMeta({ article }: { article: Article }) {
  // <html lang> follows the interface language; the article element carries its own (FR5.2, FR5.3).
  useDocumentMeta({
    title: `${article.headline} – Torgny`,
    description: describe(article),
    canonicalUrl: `${window.location.origin}/articles/${article.slug}`,
    ogLocale: OG_LOCALES[article.language],
  });
  return (
    <>
      <ArticleView article={article} />
      {/* Outside the article element, which has the article's language. A new article starts afresh. */}
      <RelatedContent key={article.slug} article={article} />
    </>
  );
}

/** Route `/articles/:slug` (FR7). */
export function ArticlePage() {
  const t = useT();
  const { slug = '' } = useParams<{ slug: string }>();
  const resource = useArticle(slug);

  if (resource.state === 'loading') {
    return (
      <div className="mx-auto max-w-reading px-4 py-10">
        <StatusMessage kind="loading">{t('article.loading')}</StatusMessage>
      </div>
    );
  }

  if (resource.state === 'error') {
    if (resource.error === 'not_found') {
      return <NotFoundPage />;
    }
    return (
      <div className="mx-auto max-w-reading px-4 py-10">
        <StatusMessage kind="error">
          <h1 className="m-0 mb-3 text-5xl font-black">{t('article.errorTitle')}</h1>
          <p className="m-0 mb-3">{t('article.errorText')}</p>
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

  return <ArticleWithMeta article={resource.data} />;
}
