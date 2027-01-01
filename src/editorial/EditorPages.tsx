// The menu and the pages for editors. Loaded only when an editor has signed in: a contributor never gets
// them (US-0201, writing NFR8.3).
import { useEffect, useRef } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { listWaiting } from '../resources/accessResource';
import { listEditorialContributors } from '../resources/editorialResource';
import { AccessSection } from './AccessSection';
import { AnalysesPage } from './AnalysesPage';
import { AnalysisPage } from './AnalysisPage';
import { ArticleEditPage } from './ArticleEditPage';
import { ArticleListPage } from './ArticleListPage';
import { AttitudesPage } from './AttitudesPage';
import type { Waiting } from './contributorModel';
import { ContributorsPage } from './ContributorsPage';
import { Frame, UnknownPage } from './Frame';
import { InboxPage } from './InboxPage';
import { menuLinkClass, newButtonClass } from './menuLink';
import {
  ANALYSES_PATH,
  ATTITUDES_PATH,
  INBOX_PATH,
  LIST_PATH,
  NEW_ARTICLE,
  PEOPLE_PATH,
  REPORTS_PATH,
  articlePath,
} from './paths';
import { PrivatePictures } from './PrivatePictures';
import { ReportsPage } from './ReportsPage';
import { ReviewChangePage } from './ReviewChangePage';
import { useSession } from './sessionContext';
import { useTexts } from './texts';
import { type Loaded, useLoaded } from './useLoaded';
import { useRouteId } from './useRouteId';

function EditorMenu({ waiting }: { waiting: Loaded<Waiting> }) {
  const { text } = useTexts();
  const { pathname } = useLocation();
  // An article is part of the articles, so the menu marks them there too (US-0613 FR1.2).
  const onArticles = pathname === LIST_PATH || pathname.startsWith(`${LIST_PATH}/artiklar/`);
  // Without a number when there is none, or when it could not be fetched.
  const count = waiting.error ? 0 : (waiting.data?.count ?? 0);
  return (
    <>
      <nav aria-label={text('tool.menu')} className="flex flex-wrap gap-x-5">
        <Link
          to={LIST_PATH}
          aria-current={onArticles ? 'page' : undefined}
          className={menuLinkClass({ isActive: onArticles })}
          data-testid="nav-articles"
        >
          {text('list.title')}
        </Link>
        <NavLink to={INBOX_PATH} className={menuLinkClass} data-testid="nav-inbox">
          <span aria-hidden={count > 0}>
            {text('inbox.title')}
            {count > 0 && (
              <span
                className="ml-2 bg-accent px-2 text-meta font-extrabold text-ink"
                data-testid="nav-inbox-count"
              >
                {count}
              </span>
            )}
          </span>
          {count > 0 && (
            <span className="sr-only">
              {text(count === 1 ? 'inbox.menuOne' : 'inbox.menuMany', { count })}
            </span>
          )}
        </NavLink>
        <NavLink to={ANALYSES_PATH} className={menuLinkClass} data-testid="nav-analyses">
          {text('analyses.title')}
        </NavLink>
        <NavLink to={REPORTS_PATH} className={menuLinkClass} data-testid="nav-reports">
          {text('reports.title')}
        </NavLink>
        <NavLink to={PEOPLE_PATH} className={menuLinkClass} data-testid="nav-contributors">
          {text('people.title')}
        </NavLink>
        <NavLink to={ATTITUDES_PATH} className={menuLinkClass} data-testid="nav-attitudes">
          {text('attitudes.menu')}
        </NavLink>
      </nav>
      {/* On every page, so that a new article never needs a detour (US-0613 FR1.3). */}
      <Link to={articlePath(NEW_ARTICLE)} className={newButtonClass} data-testid="new-article">
        <span aria-hidden="true">+&nbsp;</span>
        {text('list.new')}
      </Link>
    </>
  );
}

/** Writes one article. */
function ArticleRoute({ onDecided }: { onDecided: () => void }) {
  const article = useRouteId();
  return (
    article && (
      <PrivatePictures key={article.id}>
        <ArticleEditPage {...article} onDecided={onDecided} />
      </PrivatePictures>
    )
  );
}

function AnalysisRoute() {
  const { id = '' } = useParams();
  return <AnalysisPage key={id} id={id} />;
}

/** A text that a contributor has submitted: the same page as every article (US4.1). */
function SubmissionRoute({ onDecided }: { onDecided: () => void }) {
  const { id = '' } = useParams();
  return (
    <PrivatePictures key={id}>
      <ArticleEditPage id={id} isNew={false} fromInbox onDecided={onDecided} />
    </PrivatePictures>
  );
}

/** A contributor's change to a published text (US-0211). */
function ReviewChangeRoute({ onDecided }: { onDecided: () => void }) {
  const { id = '' } = useParams();
  return (
    <PrivatePictures key={id}>
      <ReviewChangePage id={id} onDecided={onDecided} />
    </PrivatePictures>
  );
}

/** The profiles, and who has access. Both show the same profiles. */
function PeopleRoute() {
  const profiles = useLoaded(listEditorialContributors);
  return (
    <div className="flex flex-col gap-10">
      <ContributorsPage loaded={profiles} />
      <AccessSection profiles={profiles} />
    </div>
  );
}

export default function EditorPages() {
  const { text } = useTexts();
  const session = useSession();
  const { pathname } = useLocation();
  // The number that waits is fetched when a page opens (US4.1).
  const waiting = useLoaded(listWaiting);
  const { reload } = waiting;
  const opened = useRef(pathname);
  useEffect(() => {
    if (opened.current === pathname) return;
    opened.current = pathname;
    reload();
  }, [pathname, reload]);

  return (
    <Frame session={session} menu={<EditorMenu waiting={waiting} />}>
      <Routes>
        <Route index element={<ArticleListPage />} />
        <Route path="artiklar/:id" element={<ArticleRoute onDecided={reload} />} />
        <Route path="inkommet" element={<InboxPage waiting={waiting} />} />
        <Route path="inkommet/:id" element={<SubmissionRoute onDecided={reload} />} />
        <Route path="inkommet/:id/andring" element={<ReviewChangeRoute onDecided={reload} />} />
        <Route path="skribenter" element={<PeopleRoute />} />
        <Route path="analyser" element={<AnalysesPage />} />
        <Route path="analyser/:id" element={<AnalysisRoute />} />
        <Route path="anmalningar" element={<ReportsPage />} />
        <Route path="partier" element={<AttitudesPage />} />
        <Route path="*" element={<UnknownPage to={LIST_PATH} back={text('tool.back')} />} />
      </Routes>
    </Frame>
  );
}
