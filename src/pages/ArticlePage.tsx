import { useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { ArticleClaps } from '../components/ArticleClaps';
import { ArticleView } from '../components/ArticleView';
import { RelatedContent } from '../components/RelatedContent';
import { ReportError } from '../components/ReportError';
import { SaveArticle } from '../components/SaveArticle';
import { StatusMessage } from '../components/StatusMessage';
import type { Article } from '../domain/article';
import { OG_LOCALES } from '../hooks/useDocumentMeta';
import { usePublicPage } from '../hooks/usePublicPage';
import { useT } from '../i18n/language';
import { countEndOfText } from '../lib/analytics';
import { useStatisticsChoice } from '../lib/statisticsChoice';
import { articleAlternates, articleDescription, articleTitle } from '../preview/linkPreview';
import { useArticle } from '../resources/useArticle';
import { NotFoundPage } from './NotFoundPage';

/** Nothing to see: tells when the reader has come to the end of the text (US-1014 FR3.2). */
function TextEnd() {
  const ref = useRef<HTMLDivElement>(null);
  const answer = useStatisticsChoice()?.answer;

  useEffect(() => {
    // Without it in the browser, the end is not counted.
    if (answer !== 'yes' || !ref.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) countEndOfText();
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [answer]);

  return <div ref={ref} data-testid="text-end" />;
}

function ArticleWithMeta({ article }: { article: Article }) {
  // <html lang> follows the interface language; the article element carries its own (FR5.2, FR5.3).
  usePublicPage({
    title: `${article.headline} – Torgny`,
    // As in the server's answer, for the services that run JavaScript (US-0111).
    ogTitle: articleTitle(article),
    description: articleDescription(article),
    canonicalUrl: `${window.location.origin}/articles/${article.slug}`,
    alternates: articleAlternates(article, window.location.origin),
    ogLocale: OG_LOCALES[article.language],
  });
  return (
    <>
      {/* A new article has a new end. */}
      <ArticleView article={article} textEnd={<TextEnd key={article.slug} />} />
      <ArticleClaps key={`claps-${article.slug}`} article={article} />
      <SaveArticle key={`save-${article.slug}`} article={article} />
      <ReportError article={article} />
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
