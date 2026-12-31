// The editor tool at /redaktion (editor tool FR1.1), and the way into it. App.tsx loads this module on
// demand, so that nothing in it, styles included, is on a public page (NFR2). The pages for editors and
// those for contributors are loaded one by one, for the person who has signed in (US-0201).
import { type ComponentType, Suspense, lazy } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useT } from '../i18n/language';
import '../styles/editorial.css';
import { Frame } from './Frame';
import { PASSWORD_PATH } from './paths';
import { SessionProvider } from './session';
import { useSession } from './sessionContext';
import { useTexts } from './texts';
import { Button, Loading, Message } from './ui';

/** When a part of the tool cannot be fetched, for example just after a release. */
function PartFailed() {
  const t = useT();
  const { text } = useTexts();
  return (
    <Frame>
      <Message kind="error" testId="part-failed">
        <p className="m-0 mb-3">{text('unavailable.title')}</p>
        <Button onClick={() => window.location.reload()} testId="part-retry">
          {t('action.retry')}
        </Button>
      </Message>
    </Frame>
  );
}

const part = <P extends object>(load: () => Promise<{ default: ComponentType<P> }>) =>
  lazy(() =>
    load().catch((error: unknown): { default: ComponentType<P> } => {
      console.error('[EditorialApp] a part of the tool could not be loaded', error);
      return { default: PartFailed };
    }),
  );
const EditorPages = part(() => import('./EditorPages'));
const ContributorPages = part(() => import('./ContributorPages'));
const PasswordPage = part(() => import('./PasswordPage'));

const waitingForPart = (
  <Frame>
    <Loading />
  </Frame>
);

function PagesForPerson() {
  const { contributorId } = useSession();
  return (
    <Suspense fallback={waitingForPart}>
      {contributorId === undefined ? <EditorPages /> : <ContributorPages />}
    </Suspense>
  );
}

/** The code of the link that was opened last. Only here, and never stored (writing NFR1.10). */
let linkCode = '';

/**
 * Takes the code out of the address, before the password page is loaded and before anything is sent. The
 * step in the browser's history keeps its state, which the router needs.
 */
function takeLinkCode(): string {
  const found = /^#kod=(.*)$/.exec(window.location.hash);
  if (found && window.location.pathname === PASSWORD_PATH) {
    linkCode = found[1] ?? '';
    window.history.replaceState(window.history.state, '', PASSWORD_PATH);
  }
  return linkCode;
}

export default function EditorialApp() {
  const { text } = useTexts();
  useDocumentMeta({ title: `${text('tool.name')} – Torgny`, robots: 'noindex, nofollow' });
  // Again when another link is opened in the same tab, which only changes the address.
  useLocation();
  const code = takeLinkCode();
  return (
    <Routes>
      <Route
        path="losenord"
        element={
          <Suspense fallback={waitingForPart}>
            <PasswordPage key={code} code={code} />
          </Suspense>
        }
      />
      <Route
        path="*"
        element={
          <SessionProvider frame={(content) => <Frame>{content}</Frame>}>
            <PagesForPerson />
          </SessionProvider>
        }
      />
    </Routes>
  );
}
