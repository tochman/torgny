// Who is signed in (FR1). The tool's pages are only on the page while an editor is signed in.
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { useT } from '../i18n/language';
import {
  getEditorName,
  hasSession,
  onSessionEnd,
  signOut as endSession,
} from '../resources/editorialResource';
import { Dialog } from './Dialog';
import { SessionContext, type Session } from './sessionContext';
import { SignInForm } from './SignInForm';
import { useTexts } from './texts';
import { Button, Loading, PageTitle } from './ui';
import { mayLeave } from './unsaved';

/**
 * signed_in and expired keep the pages, the latter behind a sign-in form that covers them, so that
 * an unsaved text is not lost (FR1.7). In every other state they are gone (FR1.1, FR1.2, FR1.4).
 */
type State =
  | { kind: 'checking' | 'signed_out' | 'no_access' | 'unavailable' }
  | { kind: 'signed_in' | 'expired'; name: string };

export interface SessionProviderProps {
  /** The frame around everything; gets the session when an editor is signed in. */
  frame: (content: ReactNode, session: Session | null) => ReactNode;
  children: ReactNode;
}

export function SessionProvider({ frame, children }: SessionProviderProps) {
  const t = useT();
  const { text } = useTexts();
  const [state, setState] = useState<State>({ kind: 'checking' });

  /** The session is over, but nobody asked for it: keep what is on the page. */
  const expire = useCallback(() => {
    setState((now) => (now.kind === 'signed_in' ? { kind: 'expired', name: now.name } : now));
  }, []);

  /** Asks the database who is signed in. Never trusts the session on the device alone (FR1.4). */
  const check = useCallback(async () => {
    const answer = await getEditorName();
    if (answer.ok) {
      setState(
        answer.data === null ? { kind: 'no_access' } : { kind: 'signed_in', name: answer.data },
      );
    } else if (answer.error === 'no_access') {
      setState({ kind: 'no_access' });
    } else if (answer.error === 'session_ended') {
      setState((now) => (now.kind === 'expired' ? now : { kind: 'signed_out' }));
    } else {
      // Behind the covering form the text stays; the form is still there for another try.
      setState((now) => (now.kind === 'expired' ? now : { kind: 'unavailable' }));
    }
  }, []);

  const start = useCallback(
    () => hasSession().then((found) => (found ? check() : setState({ kind: 'signed_out' }))),
    [check],
  );

  useEffect(() => {
    void start();
    const stop = onSessionEnd(expire);
    // The browser may show a page from its memory, as it was before a sign-out in another tab.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void hasSession().then((still) => still || expire());
    };
    window.addEventListener('pageshow', onPageShow);
    return () => {
      stop();
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [start, expire]);

  const signOut = useCallback(() => {
    if (!mayLeave(text('tool.leave'))) return;
    // First take everything off the page, so that the back button has nothing to show (FR1.2).
    setState({ kind: 'signed_out' });
    void endSession();
  }, [text]);

  const run = useCallback<Session['run']>(
    async (request) => {
      const result = await request;
      if (!result.ok && result.error === 'session_ended') expire();
      if (!result.ok && result.error === 'no_access') {
        // An answer may come after the editor has signed out.
        setState((now) => ('name' in now ? { kind: 'no_access' } : now));
      }
      return result;
    },
    [expire],
  );

  const name = state.kind === 'signed_in' || state.kind === 'expired' ? state.name : null;
  const session = useMemo<Session | null>(
    () => (name === null ? null : { name, signOut, run }),
    [name, signOut, run],
  );

  if (session) {
    return (
      <SessionContext value={session}>
        {frame(children, session)}
        {state.kind === 'expired' && (
          <Dialog title={text('signIn.expiredTitle')} covering testId="session-expired">
            <p className="m-0 text-md font-medium">{text('signIn.expiredText')}</p>
            <SignInForm onSignedIn={check} />
          </Dialog>
        )}
      </SessionContext>
    );
  }

  const narrow = (content: ReactNode) => (
    <div className="mx-auto flex w-full max-w-120 flex-col gap-4.5 py-6">{content}</div>
  );
  if (state.kind === 'checking') return frame(<Loading />, null);
  if (state.kind === 'signed_out') {
    return frame(
      narrow(
        <>
          <PageTitle>{text('signIn.title')}</PageTitle>
          <p className="m-0 text-md font-medium">{text('signIn.intro')}</p>
          <SignInForm onSignedIn={check} />
        </>,
      ),
      null,
    );
  }
  const noAccess = state.kind === 'no_access';
  return frame(
    narrow(
      <div
        role="alert"
        className="flex flex-col gap-4.5"
        data-testid={noAccess ? 'no-access' : 'unavailable'}
      >
        <PageTitle>{text(noAccess ? 'noAccess.title' : 'unavailable.title')}</PageTitle>
        <p className="m-0 text-md font-medium">
          {text(noAccess ? 'noAccess.text' : 'unavailable.text')}
        </p>
        {noAccess ? (
          <Button onClick={signOut} testId="sign-out" className="self-start">
            {text('signOut.button')}
          </Button>
        ) : (
          <Button onClick={() => void start()} testId="unavailable-retry" className="self-start">
            {t('action.retry')}
          </Button>
        )}
      </div>,
    ),
    null,
  );
}
