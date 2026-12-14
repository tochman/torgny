import { Link } from 'react-router-dom';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useT } from '../i18n/language';

/**
 * Shown for unknown routes and for unknown or unpublished articles and contributors
 * (FR7.6, FR9.3). The SPA cannot set an HTTP 404 status, so the page is marked noindex.
 */
export function NotFoundPage() {
  const t = useT();
  useDocumentMeta({ title: `${t('notFound.title')} – Torgny`, robots: 'noindex' });

  return (
    <div className="mx-auto flex max-w-reading flex-col gap-4 px-4 py-14" data-testid="not-found">
      <h1 className="m-0 text-6xl font-black tracking-card md:text-display-sm md:tracking-display">
        {t('notFound.title')}
      </h1>
      <p className="m-0 text-lg">{t('notFound.text')}</p>
      <p className="m-0">
        <Link
          to="/"
          className="text-lg font-extrabold underline decoration-accent decoration-3 underline-offset-4"
          data-testid="not-found-home-link"
        >
          {t('notFound.home')}
        </Link>
      </p>
    </div>
  );
}
