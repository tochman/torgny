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
import { PrivacyPage } from '../pages/PrivacyPage';
import { ReadingListPage } from '../pages/ReadingListPage';
import { SearchPage } from '../pages/SearchPage';
import { SectionPage } from '../pages/SectionPage';
import { Layout } from './Layout';
import { SECTION_PAGES } from './navigation';

/** When the tool's code cannot be fetched, for example just after a release. */
function EditorialLoadFailed() {
  const t = useT();
  return (
    <main className="p-6">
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
        <Route path="integritetspolicy" element={<PrivacyPage />} />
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
