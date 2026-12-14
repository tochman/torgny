import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { SECTIONS } from '../domain/article';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { ArticlePage } from '../pages/ArticlePage';
import { ContributorPage } from '../pages/ContributorPage';
import { ContributorsPage } from '../pages/ContributorsPage';
import { HomePage } from '../pages/HomePage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { SectionPage } from '../pages/SectionPage';
import { Layout } from './Layout';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="articles/:slug" element={<ArticlePage />} />
        {SECTIONS.map((section) => (
          <Route key={section} path={section} element={<SectionPage section={section} />} />
        ))}
        <Route path="skribenter" element={<ContributorsPage />} />
        <Route path="skribenter/:slug" element={<ContributorPage />} />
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
