import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { AboutPage } from '../pages/AboutPage';
import { ArticlePage } from '../pages/ArticlePage';
import { ContributorPage } from '../pages/ContributorPage';
import { ContributorsPage } from '../pages/ContributorsPage';
import { HomePage } from '../pages/HomePage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { SearchPage } from '../pages/SearchPage';
import { SectionPage } from '../pages/SectionPage';
import { Layout } from './Layout';
import { SECTION_PAGES } from './navigation';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="articles/:slug" element={<ArticlePage />} />
        {SECTION_PAGES.map((section) => (
          <Route key={section} path={section} element={<SectionPage section={section} />} />
        ))}
        <Route path="skribenter" element={<ContributorsPage />} />
        <Route path="skribenter/:slug" element={<ContributorPage />} />
        <Route path="sok" element={<SearchPage />} />
        <Route path="om-torgny" element={<AboutPage />} />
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
