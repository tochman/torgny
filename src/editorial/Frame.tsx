import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { Link, useLocation, useNavigationType } from 'react-router-dom';
import { LanguageSwitch } from '../app/LanguageSwitch';
import { WORDMARK_URL } from '../app/navigation';
import { useT } from '../i18n/language';
import type { PlaceState } from './paths';
import type { Session } from './sessionContext';
import { useTexts } from './texts';
import { PageTitle } from './ui';

export interface FrameProps {
  /** Left out while nobody is signed in. */
  session?: Session;
  /** The person's own menu, and what they can start from every page. */
  menu?: ReactNode;
  /** Below the page. */
  foot?: ReactNode;
  children: ReactNode;
}

/** What is around every page in the tool: the bar at the top, and the page's main part. */
export function Frame({ session, menu, foot, children }: FrameProps) {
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
          {menu}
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
      {foot}
    </div>
  );
}

/** Also for the pages of the other role, so that nobody learns anything about them (writing BR3.2). */
export function UnknownPage({ to, back }: { to: string; back: string }) {
  const { text } = useTexts();
  return (
    <div className="flex flex-col gap-4">
      <PageTitle>{text('tool.notFound')}</PageTitle>
      <Link to={to} className="self-start text-base font-bold" data-testid="to-list">
        {back}
      </Link>
    </div>
  );
}
