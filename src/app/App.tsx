import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { StatusMessage } from '../components/StatusMessage';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { useT } from '../i18n/language';
// Must listen before the router does (see the file).
import '../lib/backGuard';
import { AboutPage } from '../pages/AboutPage';
import { ArticlePage } from '../pages/ArticlePage';
import { ContributorPage } from '../pages/ContributorPage';
import { ContributorsPage } from '../pages/ContributorsPage';
import { EditorialLinePage } from '../pages/EditorialLinePage';
import { HomePage } from '../pages/HomePage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ReadingListPage } from '../pages/ReadingListPage';
import { SearchPage } from '../pages/SearchPage';
import { SectionPage } from '../pages/SectionPage';
import { Layout } from './Layout';
import { SECTION_PAGES } from './navigation';

/** When a page's code cannot be fetched, for example just after a release. */
function LoadFailed() {
  const t = useT();
  return (
    <StatusMessage kind="error">
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="h-11 bg-ink px-4.5 text-base font-bold text-paper"
        data-testid="retry-button"
      >
        {t('action.retry')}
      </button>
    </StatusMessage>
  );
}

function EditorialLoadFailed() {
  return (
    <main className="p-6">
      <LoadFailed />
    </main>
  );
}

// The editor tool is fetched only when somebody opens /redaktion (editor tool FR1.8, NFR2).
const EditorialApp = lazy(() =>
  import('../editorial/EditorialApp').catch((error: unknown) => {
    console.error('[App] the editor tool could not be loaded', error);
    return { default: EditorialLoadFailed };
  }),
);
// So that no other page carries the text (US-0201, entry NFR8.5).
const ContributorTermsPage = lazy(() =>
  import('../pages/ContributorTermsPage').catch((error: unknown) => {
    console.error('[App] the terms for contributors could not be loaded', error);
    return { default: LoadFailed };
  }),
);
// The same for the privacy policy (US-0201, leaving NFR8.9).
const PrivacyPage = lazy(() =>
  import('../pages/PrivacyPage').catch((error: unknown) => {
    console.error('[App] the privacy policy could not be loaded', error);
    return { default: LoadFailed };
  }),
);

export function AppRoutes() {
  return (
    <Routes>
      {/* Outside the public frame: the tool has its own. */}
      <Route
        path="redaktion/*"
        element={
          <Suspense fallback={null}>
            <EditorialApp />
          </Suspense>
        }
      />
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="articles/:slug" element={<ArticlePage />} />
        {SECTION_PAGES.map((section) => (
          <Route key={section} path={section} element={<SectionPage section={section} />} />
        ))}
        <Route path="skribenter" element={<ContributorsPage />} />
        <Route path="skribenter/:slug" element={<ContributorPage />} />
        <Route path="sok" element={<SearchPage />} />
        <Route path="laslista" element={<ReadingListPage />} />
        <Route path="om-torgny" element={<AboutPage />} />
        <Route path="redaktionell-linje" element={<EditorialLinePage />} />
        <Route
          path="integritetspolicy"
          element={
            <Suspense fallback={null}>
              <PrivacyPage />
            </Suspense>
          }
        />
        <Route
          path="skribentvillkor"
          element={
            <Suspense fallback={null}>
              <ContributorTermsPage />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </LanguageProvider>
  );
}
