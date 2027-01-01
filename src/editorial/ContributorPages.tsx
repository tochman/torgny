// The menu and the pages for contributors. Loaded only when a contributor has signed in: an editor never
// gets them (US-0201, writing NFR8.3).
import { Link, Route, Routes, useLocation, useParams } from 'react-router-dom';
import {
  CONTACT_PATH,
  CONTRIBUTOR_TERMS_PATH,
  CONTRIBUTORS_PATH,
  PRIVACY_PATH,
} from '../app/navigation';
import { useT } from '../i18n/language';
import { ChangeTextPage } from './ChangeTextPage';
import { Frame, UnknownPage } from './Frame';
import { menuLinkClass, newButtonClass } from './menuLink';
import { MyTextsPage } from './MyTextsPage';
import { LIST_PATH, NEW_ARTICLE, textPath } from './paths';
import { PrivatePictures } from './PrivatePictures';
import { useSession } from './sessionContext';
import { useTexts } from './texts';
import { useRouteId } from './useRouteId';
import { WriteTextPage } from './WriteTextPage';

function TextRoute() {
  const own = useRouteId();
  return (
    own && (
      <PrivatePictures key={own.id}>
        <WriteTextPage {...own} />
      </PrivatePictures>
    )
  );
}

/** The change to a text that is published (US-0211). */
function ChangeRoute() {
  const { id = '' } = useParams();
  return (
    <PrivatePictures key={id}>
      <ChangeTextPage id={id} />
    </PrivatePictures>
  );
}

export default function ContributorPages() {
  const t = useT();
  const { text } = useTexts();
  const session = useSession();
  const { pathname } = useLocation();
  // A text is part of the texts, so the menu marks them there too, as for the editors' articles.
  const onTexts = pathname === LIST_PATH || pathname.startsWith(textPath(''));

  const menu = (
    <>
      <nav aria-label={text('write.menu')} className="flex flex-wrap gap-x-5">
        <Link
          to={LIST_PATH}
          aria-current={onTexts ? 'page' : undefined}
          className={menuLinkClass({ isActive: onTexts })}
          data-testid="nav-texts"
        >
          {text('write.title')}
        </Link>
      </nav>
      <Link to={textPath(NEW_ARTICLE)} className={newButtonClass} data-testid="new-text">
        <span aria-hidden="true">+&nbsp;</span>
        {text('write.new')}
      </Link>
    </>
  );
  const foot = (
    <footer className="mx-auto flex w-full max-w-page flex-wrap gap-x-5 gap-y-2 px-4 py-7 text-base font-bold md:px-6">
      <Link to={CONTRIBUTOR_TERMS_PATH} data-testid="foot-terms">
        {t('terms.title')}
      </Link>
      <Link to={PRIVACY_PATH} data-testid="foot-privacy">
        {t('privacy.title')}
      </Link>
      <Link to={CONTACT_PATH} data-testid="foot-contact">
        {t('footer.contact')}
      </Link>
      {/* In a new tab, so that unsaved text is kept (US-0214 FR3.3). */}
      <Link to={CONTRIBUTORS_PATH} target="_blank" data-testid="foot-guide">
        {text('write.guide')} <span className="sr-only">{text('write.newTab')}</span>
      </Link>
    </footer>
  );
  return (
    <Frame session={session} menu={menu} foot={foot}>
      <Routes>
        <Route index element={<MyTextsPage />} />
        <Route path="texter/:id" element={<TextRoute />} />
        <Route path="texter/:id/andring" element={<ChangeRoute />} />
        <Route path="*" element={<UnknownPage to={LIST_PATH} back={text('write.back')} />} />
      </Routes>
    </Frame>
  );
}
