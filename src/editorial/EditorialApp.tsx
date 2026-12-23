// The editor tool at /redaktion (editor tool FR1.1). App.tsx loads this module on demand, so that
// nothing in it, styles included, is on a public page (NFR2).
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import {
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigationType,
  useParams,
} from 'react-router-dom';
import { LanguageSwitch } from '../app/LanguageSwitch';
import { WORDMARK_URL } from '../app/navigation';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useT } from '../i18n/language';
import '../styles/editorial.css';
import { AnalysesPage } from './AnalysesPage';
import { AnalysisPage } from './AnalysisPage';
import { ArticleEditPage } from './ArticleEditPage';
import { ArticleListPage } from './ArticleListPage';
import { AttitudesPage } from './AttitudesPage';
import { ContributorsPage } from './ContributorsPage';
import {
  ANALYSES_PATH,
  ATTITUDES_PATH,
  LIST_PATH,
  NEW_ARTICLE,
  PEOPLE_PATH,
  type PlaceState,
  REPORTS_PATH,
  articlePath,
} from './paths';
import { ReportsPage } from './ReportsPage';
import { SessionProvider } from './session';
import type { Session } from './sessionContext';
import { useTexts } from './texts';
import { PageTitle } from './ui';

function Frame({ session, children }: { session: Session | null; children: ReactNode }) {
  const t = useT();
  const { text } = useTexts();
  const mainRef = useRef<HTMLElement>(null);
  const { pathname, state } = useLocation();
  const navigationType = useNavigationType();

  // A new page starts at its top. The first save only gives the page another address.
  const keepsPlace = (state as PlaceState | null)?.keepPlace === true;
  useLayoutEffect(() => {
    if (navigationType !== 'POP' && !keepsPlace) window.scrollTo(0, 0);
  }, [pathname, navigationType, keepsPlace]);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-11 items-center text-base font-bold text-paper decoration-accent decoration-3 underline-offset-8 hover:underline ${isActive ? 'underline' : 'no-underline'}`;
  // An article is part of the articles, so the menu marks them there too (US-0613 FR1.2).
  const onArticles = pathname === LIST_PATH || pathname.startsWith(`${LIST_PATH}/artiklar/`);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          // Without a step in the browser's history, which the warning for unsaved text counts.
          event.preventDefault();
          mainRef.current?.focus();
        }}
        data-testid="skip-link"
      >
        {t('skipLink')}
      </a>
      <header className="surface-dark bg-ink text-paper">
        <div className="mx-auto flex max-w-page flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2.5 md:px-6">
          <span className="flex items-center gap-3">
            <img src={WORDMARK_URL} alt="Torgny" width={137} height={34} className="h-8.5 w-auto" />
            <span className="text-meta font-extrabold tracking-wide uppercase">
              {text('tool.name')}
            </span>
          </span>
          {session && (
            <nav aria-label={text('tool.menu')} className="flex flex-wrap gap-x-5">
              <Link
                to={LIST_PATH}
                aria-current={onArticles ? 'page' : undefined}
                className={linkClass({ isActive: onArticles })}
                data-testid="nav-articles"
              >
                {text('list.title')}
              </Link>
              <NavLink to={ANALYSES_PATH} className={linkClass} data-testid="nav-analyses">
                {text('analyses.title')}
              </NavLink>
              <NavLink to={REPORTS_PATH} className={linkClass} data-testid="nav-reports">
                {text('reports.title')}
              </NavLink>
              <NavLink to={PEOPLE_PATH} className={linkClass} data-testid="nav-contributors">
                {text('people.title')}
              </NavLink>
              <NavLink to={ATTITUDES_PATH} className={linkClass} data-testid="nav-attitudes">
                {text('attitudes.menu')}
              </NavLink>
            </nav>
          )}
          {session && (
            // On every page, so that a new article never needs a detour (US-0613 FR1.3).
            <Link
              to={articlePath(NEW_ARTICLE)}
              className="inline-flex min-h-11 items-center bg-accent px-4 text-base font-extrabold text-ink no-underline decoration-ink decoration-3 underline-offset-4 hover:underline"
              data-testid="new-article"
            >
              <span aria-hidden="true">+&nbsp;</span>
              {text('list.new')}
            </Link>
          )}
          <div className="ml-auto flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link
              to="/"
              className="flex min-h-11 items-center text-base font-bold text-paper no-underline decoration-accent decoration-3 underline-offset-8 hover:underline"
              data-testid="to-site"
            >
              {text('tool.site')}
            </Link>
            <LanguageSwitch />
            {session && (
              <span className="flex flex-wrap items-center gap-x-3">
                <span className="text-meta font-medium" data-testid="signed-in-as">
                  {text('tool.signedInAs', { name: session.name })}
                </span>
                <button
                  type="button"
                  onClick={session.signOut}
                  className="min-h-11 cursor-pointer border-2 border-paper bg-transparent px-3.5 text-base font-bold text-paper decoration-accent decoration-3 underline-offset-4 hover:underline"
                  data-testid="sign-out"
                >
                  {text('signOut.button')}
                </button>
              </span>
            )}
          </div>
        </div>
      </header>
      <main
        id="main"
        ref={mainRef}
        tabIndex={-1}
        className="mx-auto w-full max-w-page grow px-4 py-7 focus:outline-none md:px-6"
      >
        {children}
      </main>
    </div>
  );
}

/**
 * Writes one article. A new one gets its id here, so that it is the same before and after its first
 * save, when the address changes from "ny" to the id without anything on the page starting over.
 */
function ArticleRoute() {
  const { id = '' } = useParams();
  const { key } = useLocation();
  const [created, setCreated] = useState({ key: '', id: '' });
  const isNew = id === NEW_ARTICLE;
  if (isNew && created.key !== key) {
    setCreated({ key, id: crypto.randomUUID() });
    return null;
  }
  const articleId = isNew ? created.id : id;
  return <ArticleEditPage key={articleId} id={articleId} isNew={isNew} />;
}

function AnalysisRoute() {
  const { id = '' } = useParams();
  return <AnalysisPage key={id} id={id} />;
}

function UnknownPage() {
  const { text } = useTexts();
  return (
    <div className="flex flex-col gap-4">
      <PageTitle>{text('tool.notFound')}</PageTitle>
      <Link to={LIST_PATH} className="self-start text-base font-bold" data-testid="to-list">
        {text('tool.back')}
      </Link>
    </div>
  );
}

export default function EditorialApp() {
  const { text } = useTexts();
  useDocumentMeta({ title: `${text('tool.name')} – Torgny`, robots: 'noindex, nofollow' });
  return (
    <SessionProvider frame={(content, session) => <Frame session={session}>{content}</Frame>}>
      <Routes>
        <Route index element={<ArticleListPage />} />
        <Route path="artiklar/:id" element={<ArticleRoute />} />
        <Route path="skribenter" element={<ContributorsPage />} />
        <Route path="analyser" element={<AnalysesPage />} />
        <Route path="analyser/:id" element={<AnalysisRoute />} />
        <Route path="anmalningar" element={<ReportsPage />} />
        <Route path="partier" element={<AttitudesPage />} />
        <Route path="*" element={<UnknownPage />} />
      </Routes>
    </SessionProvider>
  );
}
