import { type FormEvent, useEffect, useRef, useState } from 'react';
import { isEmailAddress } from '../../supabase/functions/_shared/contactMessage.ts';
import { CONTACT_EMAIL } from '../app/contact';
import { useLanguage } from '../i18n/language';
import { askForPassword } from '../resources/accessResource';
import { useTexts } from './texts';
import { Button, Field, Message, inputClass } from './ui';

export interface AskForPasswordProps {
  /** Starts in the field, when the button that led here is gone. */
  focus?: boolean;
}

/** Asks for a link to choose a new password. The answer is the same for every address (entry BR3.1). */
export function AskForPassword({ focus = false }: AskForPasswordProps) {
  const { language } = useLanguage();
  const { text } = useTexts();
  const [email, setEmail] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [state, setState] = useState<'ready' | 'working' | 'failed' | 'asked'>('ready');

  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (focus || invalid) field.current?.focus();
  }, [focus, invalid]);
  const answer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The form is gone. What came instead is read out.
    if (state === 'asked') answer.current?.focus();
  }, [state]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (state === 'working') return;
    if (!isEmailAddress(email.trim())) return setInvalid(true);
    setState('working');
    const asked = await askForPassword(email, language);
    setState(asked.ok ? 'asked' : 'failed');
  };

  if (state === 'asked') {
    return (
      <div
        ref={answer}
        tabIndex={-1}
        className="flex flex-col gap-4.5 focus:outline-none"
        data-testid="password-asked"
      >
        <Message kind="info" testId="password-asked-text">
          {text('password.asked')}
        </Message>
        <p className="m-0 text-md font-medium">
          {text('password.noMail')}{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="wrap-anywhere">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </div>
    );
  }
  return (
    <form
      onSubmit={(event) => void submit(event)}
      noValidate
      className="flex flex-col gap-4.5"
      data-testid="password-ask-form"
    >
      <p className="m-0 text-md font-medium">{text('password.ask')}</p>
      {state === 'failed' && (
        <Message kind="error" testId="password-ask-failed">
          {text('password.failed')}
        </Message>
      )}
      <Field label={text('signIn.email')} errors={invalid ? [text('invite.emailInvalid')] : []}>
        {(control) => (
          <input
            {...control}
            ref={field}
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setInvalid(false);
            }}
            className={inputClass}
            data-testid="password-email"
          />
        )}
      </Field>
      <Button
        type="submit"
        look="primary"
        aria-disabled={state === 'working'}
        testId="password-ask"
        className="self-start"
      >
        {text(state === 'working' ? 'password.asking' : 'password.askSubmit')}
      </Button>
    </form>
  );
}
