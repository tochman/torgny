// Who is signed in (FR1). The tool's pages are only on the page while an editor or a contributor is signed
// in, and only for as long as it is the same person (US-0201). A contributor accepts the terms first.
import { Fragment, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { useT } from '../i18n/language';
import {
  getAccount,
  hasSession,
  onAccount,
  onSessionEnd,
  signOut as endSession,
  whoAmI,
} from '../resources/editorialResource';
import type { Person } from './contributorModel';
import { Dialog } from './Dialog';
import { SessionContext, type Session } from './sessionContext';
import { SignInForm } from './SignInForm';
import { TermsToAccept } from './TermsToAccept';
import { useTexts } from './texts';
import { Button, Loading, PageTitle } from './ui';
import { mayLeave } from './unsaved';

/**
 * signed_in and expired keep the pages, the latter behind a sign-in form that covers them, so that
 * an unsaved text is not lost (FR1.7). In every other state they are gone (FR1.1, FR1.2, FR1.4).
 * Somebody who has terms to accept sees only those. They cover the pages if the pages are open already, so
 * that new terms never cost anybody a text (entry BR1.6, BR1.7).
 */
type State =
  | { kind: 'checking' | 'signed_out' | 'unavailable' }
  /** Somebody else has signed in: the page is empty until it is known who. */
  | { kind: 'changed' }
  | { kind: 'no_access'; account: string | null }
  | {
      kind: 'signed_in' | 'expired';
      person: Exclude<Person, { role: 'none' }>;
      /** The account that the pages were opened for. */
      account: string | null;
      /** Whether the pages have been shown, so that something may be written on them. */
      opened: boolean;
    };

/** The session is over, but nobody asked for it: keep what is on the page. */
const ended = (now: State): State => {
  if (now.kind !== 'signed_in') return now;
  return now.opened ? { ...now, kind: 'expired' } : { kind: 'signed_out' };
};

export interface SessionProviderProps {
  /** The frame around what is shown while nobody is signed in. */
  frame: (content: ReactNode) => ReactNode;
  /** The pages for whoever is signed in, with their own frame. */
  children: ReactNode;
}

export function SessionProvider({ frame, children }: SessionProviderProps) {
  const t = useT();
  const { text } = useTexts();
  const [state, setState] = useState<State>({ kind: 'checking' });

  const expire = useCallback(() => setState(ended), []);

  /** Asks the database who is signed in. Never trusts the session on the device alone (FR1.4). */
  const check = useCallback(async () => {
    let account: string | null;
    let answer: Awaited<ReturnType<typeof whoAmI>>;
    do {
      account = await getAccount();
      answer = await whoAmI();
      // Somebody else signed in meanwhile, in another tab: then the answer may be about either of them.
    } while ((await getAccount()) !== account);

    if (answer.ok) {
      const person = answer.data;
      setState((now) => {
        if (person.role === 'none') return { kind: 'no_access', account };
        const isOpen = 'person' in now && now.account === account && now.opened;
        const opened = isOpen || person.role === 'editor' || person.terms === null;
        return { kind: 'signed_in', person, account, opened };
      });
    } else if (answer.error === 'no_access') {
      setState({ kind: 'no_access', account });
    } else if (answer.error === 'session_ended') {
      setState((now) => ('person' in now ? ended(now) : { kind: 'signed_out' }));
    } else {
      // What is on the page stays, and so does whatever covers it, for another try.
      setState((now) => ('person' in now ? now : { kind: 'unavailable' }));
    }
  }, []);

  /** Empties the page when it was opened for somebody else, before anything more is sent (NFR1.13). */
  const notice = useCallback((account: string) => {
    setState((now) => ('account' in now && now.account !== account ? { kind: 'changed' } : now));
  }, []);

  const start = useCallback(
    () => hasSession().then((found) => (found ? check() : setState({ kind: 'signed_out' }))),
    [check],
  );
  const changed = state.kind === 'changed';
  useEffect(() => {
    if (changed) void start();
  }, [changed, start]);

  useEffect(() => {
    void start();
    const stopEnd = onSessionEnd(expire);
    const stopAccount = onAccount(notice);
    // The browser may show a page from its memory, as it was before a sign-out in another tab.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void getAccount().then((now) => (now ? notice(now) : expire()));
    };
    window.addEventListener('pageshow', onPageShow);
    return () => {
      stopEnd();
      stopAccount();
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [start, expire, notice]);

  const signOut = useCallback(() => {
    if (!mayLeave(text('tool.leave'))) return;
    // First take everything off the page, so that the back button has nothing to show (FR1.2).
    setState({ kind: 'signed_out' });
    void endSession();
  }, [text]);

  const present = state.kind === 'signed_in' || state.kind === 'expired' ? state : null;
  const person = present?.person;
  const account = present?.account ?? null;

  const run = useCallback<Session['run']>(
    async (request) => {
      const result = await request;
      if (result.ok) return result;
      // An answer may come after the person has signed out, or for somebody who was signed in before.
      if (result.error === 'session_ended') {
        setState((now) => ('person' in now && now.account === account ? ended(now) : now));
      }
      if (result.error === 'no_access') {
        setState((now) =>
          'person' in now && now.account === account ? { kind: 'no_access', account } : now,
        );
        // Perhaps it was refused because somebody else has signed in, without the page being told.
        void getAccount().then((now) => now && notice(now));
      }
      return result;
    },
    [notice, account],
  );

  const session = useMemo<Session | null>(
    () =>
      person
        ? {
            name: person.name,
            contributorId: person.role === 'contributor' ? person.contributorId : undefined,
            byline: person.role === 'contributor' ? person.byline : undefined,
            signOut,
            recheck: check,
            run,
          }
        : null,
    [person, signOut, check, run],
  );

  const mustAccept = person?.role === 'contributor' && person.terms ? person : null;
  /** Back to the page, to copy what is on it. Saving is still refused until the terms are accepted. */
  const uncover = () =>
    setState((now) =>
      'person' in now && now.person.role === 'contributor'
        ? { ...now, person: { ...now.person, terms: null } }
        : now,
    );

  if (session && !present?.opened) {
    return (
      <SessionContext value={session}>
        {frame(mustAccept && <TermsToAccept key={account} person={mustAccept} />)}
      </SessionContext>
    );
  }
  if (session) {
    return (
      <SessionContext value={session}>
        {/* For another account everything starts from nothing. */}
        <Fragment key={account}>{children}</Fragment>
        {state.kind === 'expired' && (
          <Dialog title={text('signIn.expiredTitle')} covering testId="session-expired">
            <p className="m-0 text-md font-medium">{text('signIn.expiredText')}</p>
            <SignInForm onSignedIn={check} covering />
          </Dialog>
        )}
        {state.kind === 'signed_in' && mustAccept && (
          <TermsToAccept key={account} person={mustAccept} onBack={uncover} />
        )}
      </SessionContext>
    );
  }

  const narrow = (content: ReactNode) => (
    <div className="mx-auto flex w-full max-w-120 flex-col gap-4.5 py-6">{content}</div>
  );
  if (state.kind === 'checking' || changed) return frame(<Loading />);
  if (state.kind === 'signed_out') {
    return frame(
      narrow(
        <>
          <PageTitle>{text('signIn.title')}</PageTitle>
          <p className="m-0 text-md font-medium">{text('signIn.intro')}</p>
          <SignInForm onSignedIn={check} />
        </>,
      ),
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
  );
}
