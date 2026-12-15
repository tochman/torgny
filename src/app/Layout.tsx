import { Outlet } from 'react-router-dom';
import { useScrollToNewPage } from '../hooks/useScrollToNewPage';
import { useT } from '../i18n/language';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

/** Page shell with semantic landmarks and a skip link (NFR1, FR4). */
export function Layout() {
  const t = useT();
  useScrollToNewPage();
  return (
    <div className="flex min-h-dvh flex-col">
      <a className="skip-link" href="#main" data-testid="skip-link">
        {t('skipLink')}
      </a>
      <SiteHeader />
      {/* At least one screen tall, so the footer never sits in view while content loads and then jumps (NFR3, CLS). */}
      <main id="main" className="min-h-dvh grow focus:outline-none" tabIndex={-1}>
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
