import { type FormEvent, useRef, useState } from 'react';
import { isEmailAddress } from '../../supabase/functions/_shared/contactMessage.ts';
import { LANGUAGES, type Language } from '../domain/article';
import { useLanguage } from '../i18n/language';
import { connectProfile, inviteContributor, saveProfile } from '../resources/accessResource';
import type { InviteOutcome, RemovedPerson } from './contributorModel';
import { ProfileFields } from './ContributorDialog';
import { Dialog } from './Dialog';
import { fieldId } from './fieldProblems';
import type { EditorialContributor, Problem } from './model';
import { EMPTY_PROFILE, type UnsavedProfile, profileToSave } from './profile';
import { ProfileChoice, type ProfileWay } from './ProfileChoice';
import { useSession } from './sessionContext';
import { type TextKey, useTexts } from './texts';
import { Button, Field, Message, inputClass } from './ui';

/** The person is saved, whether the e-mail was sent or not: the list then shows it. */
export type InviteResult = 'sent' | 'not_sent' | 'limit';

/** How it went with the profile. Left out when it is written later. */
export type ProfileResult =
  { saved: true } | { saved: false; contributorId: string; unsaved?: UnsavedProfile };

export interface InviteDialogProps {
  /** The profiles that exist, to choose among. */
  profiles: EditorialContributor[];
  onDone: (result: InviteResult, name: string, profile?: ProfileResult) => void;
  /** The address belongs to somebody whose access is to be given back instead (leaving BR2.4). */
  onRestore: (person: { contributorId: string; name: string }) => void;
  onClose: () => void;
}

/** Invites somebody to write for Torgny by e-mail (US1.1). */
export function InviteDialog({ profiles, onDone, onRestore, onClose }: InviteDialogProps) {
  const { t, formatDate } = useLanguage();
  const { text, problem, moment } = useTexts();
  const { run } = useSession();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [language, setLanguage] = useState<Language>('sv');
  const [working, setWorking] = useState(false);
  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [failure, setFailure] = useState<TextKey | null>(null);
  /** Who has the address, when that person's access was removed. */
  const [removed, setRemoved] = useState<RemovedPerson | null>(null);
  /**
   * Whom the last try was for. The same address keeps its id, so that trying again after a lost answer
   * invites once; another address is another person.
   */
  const asked = useRef({ email: '', id: '' });
  const form = useRef<HTMLFormElement>(null);
  const [way, setWay] = useState<ProfileWay>('later');
  const [profileId, setProfileId] = useState('');
  const [profileError, setProfileError] = useState('');
  /** Its name is the one above. The id is made once, as for the person. */
  const [newId] = useState(() => crypto.randomUUID());
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [profileProblems, setProfileProblems] = useState<Problem[]>([]);

  const showErrors = (forName: string, forEmail: string) => {
    setNameError(forName);
    setEmailError(forEmail);
    const wrong = forName ? 'name' : forEmail ? 'email' : null;
    if (wrong) form.current?.querySelector<HTMLElement>(`[name=${wrong}]`)?.focus();
  };

  /** What is missing for the choice of profile. The database checks it all again. */
  const isProfileMissing = (): boolean => {
    if (way === 'existing' && !profileId) {
      setProfileError(text('invite.profileMissing'));
      document.getElementById(fieldId('profile'))?.focus();
      return true;
    }
    const missing = (['role', 'bio'] as const).filter(
      (field) => way === 'new' && profile[field].trim() === '',
    );
    setProfileProblems(missing.map((field) => ({ field, reason: 'missing' })));
    if (missing[0]) document.getElementById(fieldId(missing[0]))?.focus();
    return missing.length > 0;
  };

  /**
   * Saves the profile when the person is invited, also when the e-mail was not sent. The person stays invited if
   * it fails, and what was written is handed over (decisions NFR7.44).
   */
  const giveProfile = async (contributorId: string): Promise<ProfileResult | undefined> => {
    if (way === 'later') return undefined;
    if (way === 'existing') {
      const result = await run(connectProfile(contributorId, profileId));
      return result.ok && result.data === 'done'
        ? { saved: true }
        : { saved: false, contributorId };
    }
    const content = { ...profile, name: name.trim() };
    const result = await run(saveProfile(contributorId, profileToSave(newId, null, content)));
    if (result.ok && result.data.outcome === 'saved') return { saved: true };
    const problems = result.ok && result.data.outcome === 'problems' ? result.data.problems : [];
    return { saved: false, contributorId, unsaved: { id: newId, content, problems } };
  };

  const answer = async (result: InviteOutcome) => {
    switch (result.outcome) {
      case 'sent':
      case 'not_sent':
      case 'limit':
        return onDone(result.outcome, name.trim(), await giveProfile(asked.current.id));
      case 'already_invited':
      case 'already_active':
        return showErrors('', text('invite.known', { name: result.name }));
      case 'was_removed':
        setRemoved(result);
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
    setRemoved(null);
    const address = email.trim().toLowerCase();
    let forName = '';
    if (name.trim() === '') forName = problem({ field: 'name', reason: 'missing' });
    else if ([...name.trim()].length > 200)
      forName = problem({ field: 'name', reason: 'too_long' });
    const forEmail = isEmailAddress(address) ? '' : text('invite.emailInvalid');
    showErrors(forName, forEmail);
    if (forName || forEmail || isProfileMissing()) return;

    if (asked.current.email !== address) {
      asked.current = { email: address, id: crypto.randomUUID() };
    }
    setWorking(true);
    const result = await run(
      inviteContributor({ id: asked.current.id, name: name.trim(), email: address, language }),
    );
    if (result.ok) await answer(result.data);
    setWorking(false);
    if (!result.ok)
      setFailure(result.error === 'network' ? 'invite.noAnswer' : `error.${result.error}`);
  };

  const close = () => {
    const isEmpty = !name && !email && profile === EMPTY_PROFILE;
    if (isEmpty || window.confirm(text('tool.leave'))) onClose();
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
              onChange={(event) => {
                setEmail(event.target.value);
                setRemoved(null);
              }}
              className={inputClass}
              data-testid="invite-email"
            />
          )}
        </Field>
        {removed && (
          <Message kind="info" testId="invite-removed">
            <p className="m-0 mb-3">
              {text(removed.mustBeInvited ? 'invite.restoreInvites' : 'invite.restoreAsBefore', {
                name: removed.name,
              })}{' '}
              {text(removed.textsKept ? 'invite.textsKept' : 'invite.textsGone', {
                date: formatDate(removed.textsUntil),
              })}
            </p>
            <Button onClick={() => onRestore(removed)} testId="invite-restore">
              {text('access.restore')}
            </Button>
          </Message>
        )}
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
        <ProfileChoice
          ways={['later', 'existing', 'new']}
          way={way}
          onWay={(next) => {
            setWay(next);
            setProfileError('');
          }}
          profiles={profiles}
          profileId={profileId}
          onProfile={(id) => {
            setProfileId(id);
            setProfileError('');
          }}
          error={profileError}
        />
        {way === 'new' && (
          <>
            <Message kind="info" testId="contributor-public">
              {text('profile.hidden')}
            </Message>
            <ProfileFields
              content={profile}
              onChange={(part) => {
                setProfile((now) => ({ ...now, ...part }));
                setProfileProblems((now) => now.filter(({ field }) => !(field in part)));
              }}
              problems={profileProblems}
            />
          </>
        )}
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
