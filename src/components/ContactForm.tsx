import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CONTACT_FIELDS,
  CONTACT_REASONS,
  type ContactField,
  type ContactProblems,
  type ContactReason,
  checkContact,
} from '../../supabase/functions/_shared/contactMessage.ts';
import { CONTACT_EMAIL } from '../app/contact';
import { PRIVACY_PATH } from '../app/navigation';
import { useLanguage } from '../i18n/language';
import { type ContactResult, sendContactMessage } from '../resources/contactResource';

const CONTROL = 'w-full min-w-0 border-2 border-ink bg-paper px-3 text-lg font-medium text-ink';
const ERROR = 'text-base font-bold text-status-note';

/** The reasons with a help text of their own. */
const HELP = {
  error: 'contact.reason.error.help',
  complaint: 'contact.reason.complaint.help',
  illegal: 'contact.reason.illegal.help',
} as const;

interface FieldProps {
  name: ContactField;
  help?: string;
  problems: ContactProblems;
  children: (control: {
    id: string;
    name: string;
    'aria-describedby': string | undefined;
    'aria-invalid': boolean;
    'data-testid': string;
  }) => ReactNode;
}

/** A label and its control, with what is wrong with it and a help text (FR2.2, NFR3). */
function Field({ name, help, problems, children }: FieldProps) {
  const { t } = useLanguage();
  const id = useId();
  const problem = problems[name];
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-extrabold tracking-wide uppercase">
        {t(`contact.field.${name}`)}
      </label>
      {children({
        id,
        name,
        'aria-describedby':
          [problem && `${id}-problem`, help && `${id}-help`].filter(Boolean).join(' ') || undefined,
        'aria-invalid': problem !== undefined,
        'data-testid': `contact-${name}`,
      })}
      {problem && (
        <span id={`${id}-problem`} className={ERROR}>
          {problem === 'not_allowed'
            ? t('contact.failed', { email: CONTACT_EMAIL })
            : t(`contact.problem.${problem}`)}
        </span>
      )}
      {/* Always present, so that screen readers announce the help for a reason when it appears. */}
      <span id={`${id}-help`} aria-live="polite" className="text-base font-medium">
        {help}
      </span>
    </div>
  );
}

/** The form that sends a message to Torgny's mailbox, in the contact section (US-1013 FR1, FR2). */
export function ContactForm() {
  const { language, t } = useLanguage();
  const formRef = useRef<HTMLFormElement>(null);
  const trapRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLParagraphElement>(null);
  const shownAt = useRef(0);
  const [reason, setReason] = useState<ContactReason>();
  const [problems, setProblems] = useState<ContactProblems>({});
  const [state, setState] = useState<'open' | 'sending' | ContactResult>('open');

  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  // After the texts are on the page, so that a screen reader reads them with the field.
  useEffect(() => {
    const first = CONTACT_FIELDS.find((name) => problems[name]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }, [problems]);

  // The button that had focus is gone with the form.
  useEffect(() => {
    if (state === 'received') doneRef.current?.focus();
  }, [state]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state === 'sending') return;
    const { website, ...written } = Object.fromEntries(new FormData(event.currentTarget));
    const checked = checkContact({ ...written, language });
    if (!checked.ok) {
      setProblems(checked.problems);
      setState('open');
      return;
    }
    setProblems({});
    setState('sending');
    const result = await sendContactMessage(checked.message, {
      website: String(website),
      elapsed: Math.round(performance.now() - shownAt.current),
    });
    // If the visitor's browser filled in the hidden field, the next attempt must work (FR4.1).
    if (trapRef.current) trapRef.current.value = '';
    setState(result);
  };

  if (state === 'received') {
    return (
      <p
        ref={doneRef}
        role="status"
        tabIndex={-1}
        className="m-0 text-xl font-extrabold focus:outline-none"
        data-testid="contact-done"
      >
        {t('contact.done')}
      </p>
    );
  }

  const [beforePolicy, afterPolicy] = t('contact.notice').split('{policy}');
  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(event) => void submit(event)}
      className="relative flex flex-col gap-3.5"
      data-testid="contact-form"
    >
      <Field
        name="reason"
        problems={problems}
        help={reason && reason in HELP ? t(HELP[reason as keyof typeof HELP]) : undefined}
      >
        {(control) => (
          <select
            {...control}
            required
            value={reason ?? ''}
            onChange={(event) =>
              setReason(CONTACT_REASONS.find((known) => known === event.target.value))
            }
            className={`${CONTROL} h-13`}
          >
            <option value="">{t('contact.field.reason.choose')}</option>
            {CONTACT_REASONS.map((known) => (
              <option key={known} value={known}>
                {t(`contact.reason.${known}`)}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field name="message" problems={problems}>
        {(control) => <textarea {...control} required rows={7} className={`${CONTROL} py-2.5`} />}
      </Field>
      <Field name="name" problems={problems}>
        {(control) => (
          <input {...control} type="text" autoComplete="name" className={`${CONTROL} h-13`} />
        )}
      </Field>
      <Field name="email" problems={problems} help={t('contact.field.email.help')}>
        {(control) => (
          <input {...control} type="email" autoComplete="email" className={`${CONTROL} h-13`} />
        )}
      </Field>
      {/* Nobody sees or reaches this field, so what fills it in is a robot (FR4.1). */}
      <div aria-hidden="true" className="sr-only">
        <input ref={trapRef} type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <p className="m-0 text-base font-medium">
        {beforePolicy}
        <Link
          to={PRIVACY_PATH}
          className="font-extrabold underline decoration-accent decoration-3 underline-offset-4"
          data-testid="contact-privacy-policy"
        >
          {t('contact.notice.policy')}
        </Link>
        {afterPolicy}
      </p>
      {(state === 'failed' || state === 'limit') && (
        <p role="alert" className={`m-0 ${ERROR}`} data-testid="contact-error">
          {t(`contact.${state}`, { email: CONTACT_EMAIL })}
        </p>
      )}
      {/* Never disabled: it would lose the focus. A second press while it sends does nothing. */}
      <button
        type="submit"
        className="h-13 self-start bg-ink px-4.5 text-base font-bold text-paper decoration-accent decoration-3 underline-offset-4 hover:underline"
        data-testid="contact-submit"
      >
        {t(state === 'sending' ? 'contact.sending' : 'contact.send')}
      </button>
    </form>
  );
}
