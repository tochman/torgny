import { Link } from 'react-router-dom';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

/**
 * FR1.6: shown for unknown routes and for unknown or unpublished article slugs.
 * The SPA cannot set an HTTP 404 status, so the page is marked noindex instead.
 */
export function NotFoundPage() {
  useDocumentMeta({ title: 'Sidan hittades inte – Torgny', lang: 'sv', robots: 'noindex' });

  return (
    <div className="content" data-testid="not-found">
      <h1 className="page-title">Sidan hittades inte</h1>
      <p lang="en">Page not found.</p>
      <p>Sidan du letar efter finns inte eller är inte publicerad.</p>
      <p>
        <Link to="/" data-testid="not-found-home-link">
          Till startsidan
        </Link>
      </p>
    </div>
  );
}
