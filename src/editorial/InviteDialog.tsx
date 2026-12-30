import { type FormEvent, useRef, useState } from 'react';
import { isEmailAddress } from '../../supabase/functions/_shared/contactMessage.ts';
import { LANGUAGES, type Language } from '../domain/article';
import { useT } from '../i18n/language';
import { inviteContributor } from '../resources/accessResource';
import type { InviteOutcome } from './contributorModel';
import { Dialog } from './Dialog';
import { useSession } from './sessionContext';
import { type TextKey, useTexts } from './texts';
import { Button, Field, Message, inputClass } from './ui';

/** The person is saved, whether the e-mail was sent or not: the list then shows it. */
export type InviteResult = 'sent' | 'not_sent' | 'limit';

export interface InviteDialogProps {
  onDone: (result: InviteResult, name: string) => void;
  onClose: () => void;
}

/** Invites somebody to write for Torgny by e-mail (US1.1). */
export function InviteDialog({ onDone, onClose }: InviteDialogProps) {
  const t = useT();
  const { text, problem, moment } = useTexts();
  const { run } = useSession();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [language, setLanguage] = useState<Language>('sv');
  const [working, setWorking] = useState(false);
  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [failure, setFailure] = useState<TextKey | null>(null);
  /**
   * Whom the last try was for. The same address keeps its id, so that trying again after a lost answer
   * invites once; another address is another person.
   */
  const asked = useRef({ email: '', id: '' });
  const form = useRef<HTMLFormElement>(null);

  const showErrors = (forName: string, forEmail: string) => {
    setNameError(forName);
    setEmailError(forEmail);
    const wrong = forName ? 'name' : forEmail ? 'email' : null;
    if (wrong) form.current?.querySelector<HTMLElement>(`[name=${wrong}]`)?.focus();
  };

  const answer = (result: InviteOutcome) => {
    switch (result.outcome) {
      case 'sent':
      case 'not_sent':
      case 'limit':
        return onDone(result.outcome, name.trim());
      case 'already_invited':
      case 'already_active':
        return showErrors('', text('invite.known', { name: result.name }));
      case 'was_removed':
        return showErrors(
          '',
          text('invite.was_removed', { name: result.name, time: moment(result.since) }),
        );
      case 'is_editor':
        return showErrors('', text('invite.is_editor'));
      case 'busy':
      case 'state_changed':
        return setFailure('access.result.busy');
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (working) return;
    setFailure(null);
    const address = email.trim().toLowerCase();
    let forName = '';
    if (name.trim() === '') forName = problem({ field: 'name', reason: 'missing' });
    else if ([...name.trim()].length > 200)
      forName = problem({ field: 'name', reason: 'too_long' });
    const forEmail = isEmailAddress(address) ? '' : text('invite.emailInvalid');
    showErrors(forName, forEmail);
    if (forName || forEmail) return;

    if (asked.current.email !== address) {
      asked.current = { email: address, id: crypto.randomUUID() };
    }
    setWorking(true);
    const result = await run(
      inviteContributor({ id: asked.current.id, name: name.trim(), email: address, language }),
    );
    setWorking(false);
    if (result.ok) answer(result.data);
    else setFailure(result.error === 'network' ? 'invite.noAnswer' : `error.${result.error}`);
  };

  const close = () => {
    if ((!name && !email) || window.confirm(text('tool.leave'))) onClose();
  };

  return (
    <Dialog title={text('access.invite')} onClose={close} testId="invite-dialog">
      <form
        ref={form}
        onSubmit={(event) => void submit(event)}
        noValidate
        className="flex flex-col gap-4.5"
      >
        <Field
          label={text('people.name')}
          hint={text('invite.nameHint')}
          errors={nameError ? [nameError] : []}
        >
          {(control) => (
            <input
              {...control}
              name="name"
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
              data-testid="invite-name"
            />
          )}
        </Field>
        <Field label={text('signIn.email')} errors={emailError ? [emailError] : []}>
          {(control) => (
            <input
              {...control}
              name="email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
              data-testid="invite-email"
            />
          )}
        </Field>
        <Field label={text('invite.language')}>
          {(control) => (
            <select
              {...control}
              value={language}
              onChange={(event) =>
                setLanguage(LANGUAGES.find((value) => value === event.target.value) ?? 'sv')
              }
              className={inputClass}
              data-testid="invite-language"
            >
              {LANGUAGES.map((value) => (
                <option key={value} value={value}>
                  {t(`language.${value}`)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <p className="m-0 text-meta font-medium text-text-muted">{text('invite.about')}</p>
        {failure && (
          <Message kind="error" testId="invite-failure">
            {text(failure)}
          </Message>
        )}
        <div className="flex flex-wrap gap-3">
          <Button onClick={close} testId="invite-cancel">
            {text('tool.cancel')}
          </Button>
          <Button type="submit" look="primary" disabled={working} testId="invite-send">
            {text(working ? 'access.sending' : 'invite.send')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
