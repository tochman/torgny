import { type FormEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { passwordProblem } from '../../supabase/functions/_shared/passwordRules.ts';
import { CONTACT_EMAIL } from '../app/contact';
import { useT } from '../i18n/language';
import { choosePassword, openLink } from '../resources/accessResource';
import { AskForPassword } from './AskForPassword';
import { hasSession, signIn, signOut, whoAmI } from '../resources/editorialResource';
import { Frame } from './Frame';
import { LIST_PATH } from './paths';
import { type TextKey, useTexts } from './texts';
import { Button, Field, Loading, Message, PageTitle, inputClass } from './ui';

type State =
  | { kind: 'loading' | 'failed' | 'invalid' }
  /** Asks for a link. "again": from the page about a link that does not work. */
  | { kind: 'ask'; again?: boolean }
  /** The link works, and is for somebody who is invited or has forgotten the password. */
  | { kind: 'form'; purpose: 'invitation' | 'password' }
  /** Somebody is signed in here. The name is missing when it could not be found out. */
  | { kind: 'signed_in'; name?: string }
  /** Nothing more to do here: the person signs in. */
  | { kind: 'sign_in'; message: TextKey };

/**
 * Where the link in an e-mail leads: the person chooses a password and is let in, after an invitation (US1.2)
 * or when the password was forgotten (US1.5). Without a link the page asks for an address to send one to.
 */
export default function PasswordPage({ code }: { code: string }) {
  const t = useT();
  const { text } = useTexts();
  const navigate = useNavigate();
  const [state, setState] = useState<State>({ kind: code ? 'loading' : 'ask' });
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState<TextKey | null>(null);
  const [message, setMessage] = useState<TextKey | null>(null);
  /** An answer has been lost, so a link that does not work any more may have been used by this page. */
  const lost = useRef(false);

  const open = useCallback(async () => {
    const link = await openLink(code);
    if (!link.ok) setState({ kind: 'failed' });
    else if (link.data === 'invalid') setState({ kind: 'invalid' });
    else setState({ kind: 'form', purpose: link.data });
  }, [code]);

  /** Choosing a password signs somebody else out here, so that is asked about first (NFR1.15). */
  const askFirst = useCallback(async () => {
    const person = await whoAmI();
    // The device had a session that is not valid any more: nobody is signed out.
    if (!person.ok && person.error === 'session_ended') return open();
    const name = person.ok && person.data.role !== 'none' ? person.data.name : undefined;
    setState({ kind: 'signed_in', name });
  }, [open]);

  useEffect(() => {
    if (code) void hasSession().then((found) => (found ? askFirst() : open()));
  }, [code, askFirst, open]);

  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // What is wrong stands at the field, and is read out with it.
    if (problem) field.current?.focus();
  }, [problem]);

  const retry = (action: () => Promise<void>) => {
    setState({ kind: 'loading' });
    void action();
  };

  const save = async () => {
    const chosen = await choosePassword(code, password);
    if (!chosen.ok) {
      // It may have been saved all the same. The link tells: it works only until then (W3).
      lost.current = true;
      const link = await openLink(code);
      if (link.ok && link.data === 'invalid') {
        return setState({ kind: 'sign_in', message: 'password.perhapsSaved' });
      }
      return setMessage('password.failed');
    }
    switch (chosen.data.outcome) {
      case 'done': {
        const signedIn = await signIn(chosen.data.email, password);
        if (!signedIn.ok) return setState({ kind: 'sign_in', message: 'password.saved' });
        return navigate(LIST_PATH, { replace: true });
      }
      case 'password_refused':
        return setProblem(`password.${chosen.data.reason}`);
      case 'account_exists':
        return setState({ kind: 'sign_in', message: 'password.account_exists' });
      case 'busy':
        return setMessage('password.busy');
      case 'invalid':
        return setState(
          lost.current
            ? { kind: 'sign_in', message: 'password.perhapsSaved' }
            : { kind: 'invalid' },
        );
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (working) return;
    const reason = passwordProblem(password);
    setMessage(null);
    setProblem(reason && `password.${reason}`);
    if (reason) return;
    setWorking(true);
    await save();
    setWorking(false);
  };

  const page = (title: TextKey, content: ReactNode) => (
    <Frame>
      <div className="mx-auto flex w-full max-w-120 flex-col gap-4.5 py-6">
        <PageTitle>{text(title)}</PageTitle>
        {content}
      </div>
    </Frame>
  );
  const toSignIn = (
    <Link to={LIST_PATH} className="self-start text-base font-bold" data-testid="to-sign-in">
      {text('password.toSignIn')}
    </Link>
  );

  switch (state.kind) {
    case 'loading':
      return (
        <Frame>
          <Loading />
        </Frame>
      );
    case 'failed':
      return page(
        'password.failed',
        <Button onClick={() => retry(open)} testId="password-retry" className="self-start">
          {t('action.retry')}
        </Button>,
      );
    case 'signed_in':
      return page(
        'password.title',
        <>
          <p className="m-0 text-md font-medium" data-testid="password-signed-in">
            {state.name
              ? text('password.signedIn', { name: state.name })
              : text('password.signedInUnknown')}
          </p>
          <p className="m-0 text-md font-bold">{text('password.unsavedElsewhere')}</p>
          <Button
            look="primary"
            onClick={() => retry(() => signOut().then(open))}
            testId="password-continue"
            className="self-start"
          >
            {text('password.continue')}
          </Button>
        </>,
      );
    case 'invalid':
      return page(
        'password.invalidTitle',
        <div className="flex flex-col gap-4.5" data-testid="password-invalid">
          <p className="m-0 text-md font-medium">{text('password.invalidText')}</p>
          <Button
            onClick={() => setState({ kind: 'ask', again: true })}
            testId="password-ask-again"
            className="self-start"
          >
            {text('password.askAgain')}
          </Button>
          <p className="m-0 text-md font-medium">
            {text('password.askForNew')}{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="break-words" data-testid="password-mail">
              {CONTACT_EMAIL}
            </a>
          </p>
          {toSignIn}
        </div>,
      );
    case 'sign_in':
      return page(
        'password.title',
        <>
          <Message kind="info" testId="password-sign-in">
            {text(state.message)}
          </Message>
          {toSignIn}
        </>,
      );
    case 'ask':
      return page('password.newTitle', <AskForPassword focus={state.again} />);
    case 'form': {
      const isNew = state.purpose === 'password';
      return page(
        isNew ? 'password.newTitle' : 'password.title',
        <form
          onSubmit={(event) => void submit(event)}
          noValidate
          className="flex flex-col gap-4.5"
          data-testid="password-form"
        >
          <p className="m-0 text-md font-medium">
            {text(isNew ? 'password.newIntro' : 'password.intro')}
          </p>
          {message && (
            <Message kind="error" testId="password-message">
              {text(message)}
            </Message>
          )}
          <Field
            label={text('signIn.password')}
            hint={text('password.hint')}
            errors={problem ? [text(problem)] : []}
          >
            {(control) => (
              <input
                {...control}
                ref={field}
                type={visible ? 'text' : 'password'}
                autoComplete="new-password"
                autoCapitalize="none"
                spellCheck={false}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={inputClass}
                data-testid="password-field"
              />
            )}
          </Field>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" look="primary" disabled={working} testId="password-submit">
              {text(working ? 'edit.saving' : 'password.submit')}
            </Button>
            <Button onClick={() => setVisible(!visible)} testId="password-show">
              {text(visible ? 'password.hide' : 'password.show')}
            </Button>
          </div>
          {!isNew && (
            <p className="m-0 text-meta font-medium text-text-muted">{text('password.fulcrum')}</p>
          )}
        </form>,
      );
    }
  }
}
