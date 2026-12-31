import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLanguage } from '../i18n/language';
import { listAccess, resendInvitation, restoreAccess } from '../resources/accessResource';
import type { Access } from './contributorModel';
import { ContributorDialog } from './ContributorDialog';
import { InviteDialog } from './InviteDialog';
import type { EditorialContributor } from './model';
import type { UnsavedProfile } from './profile';
import { ProfileDialog } from './ProfileDialog';
import { RemoveAccessDialog } from './RemoveAccessDialog';
import { useSession } from './sessionContext';
import { type TextKey, useTexts } from './texts';
import { Button, LoadError, Loading, Message } from './ui';
import { type Loaded, useLoaded } from './useLoaded';

interface OpenProfile {
  person: { contributorId: string; name: string };
  /** The one that the person has. */
  profile?: EditorialContributor;
  /** Whether that one can be exchanged. */
  mayChangeProfile?: boolean;
  /** Written in the invitation, but not saved. */
  unsaved?: UnsavedProfile;
}

/** Who can write for Torgny in the tool, who is invited to (US1.1), and the profile of each (US5.2). */
export function AccessSection({ profiles }: { profiles: Loaded<EditorialContributor[]> }) {
  const { t, formatDate } = useLanguage();
  const { text, moment } = useTexts();
  const { run } = useSession();
  const { data: people, error, reload, replace } = useLoaded(listAccess);
  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState<Access | null>(null);
  /** The person that a new link is being sent to. */
  const [sending, setSending] = useState<string | null>(null);
  /** The person whose access is being given back. */
  const [restoring, setRestoring] = useState<string | null>(null);
  /** The list is read again after a change, and nobody can be changed until it is there. */
  const [reading, setReading] = useState(false);
  const busy = sending !== null || restoring !== null || reading;
  const resultRef = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<{ key: TextKey; name: string; good: boolean } | null>(null);

  const [open, setOpen] = useState<OpenProfile | null>(null);

  const say = (outcome: string, name: string) => {
    // "sent" is good news. Everything else is something to look at.
    setResult({ key: `access.result.${outcome}` as TextKey, name, good: outcome === 'sent' });
    reload();
  };

  const resend = async ({ contributorId, name }: Access) => {
    if (busy) return;
    setResult(null);
    setSending(contributorId);
    const answer = await run(resendInvitation(contributorId));
    setSending(null);
    if (answer.ok) say(answer.data.outcome, name);
    else say('noAnswer', name);
  };

  /**
   * Says what came of removing access or giving it back, and reads the list before anybody can try again (leaving
   * NFR7.104). The button that was pressed goes with it, so the message takes the focus (leaving NFR5.11).
   */
  const changed = async (outcome: string, name: string) => {
    flushSync(() => {
      setRemoving(null);
      setRestoring(null);
      setReading(true);
      const good = ['sent', 'active', 'removed'].includes(outcome);
      setResult({ key: `access.result.${outcome}` as TextKey, name, good });
    });
    resultRef.current?.focus();
    const now = await run(listAccess());
    if (now.ok) replace(now.data);
    else reload();
    setReading(false);
  };

  const restore = async ({ contributorId, name }: Pick<Access, 'contributorId' | 'name'>) => {
    if (busy) return;
    setResult(null);
    setRestoring(contributorId);
    const answer = await run(restoreAccess(contributorId));
    if (!answer.ok) return changed('unknown', name);
    const isAsBefore = answer.data === 'state_changed' || answer.data === 'not_found';
    await changed(isAsBefore ? 'changed' : answer.data, name);
  };

  const changeProfile = ({ contributorId, name, profileId, mayChangeProfile }: Access) => {
    setResult(null);
    const profile = profiles.data?.find(({ id }) => id === profileId);
    if (!profiles.data || (profileId && !profile)) {
      setResult({ key: 'people.failed', name, good: false });
      return profiles.reload();
    }
    setOpen({ person: { contributorId, name }, profile, mayChangeProfile });
  };
  const profileSaved = (written?: EditorialContributor) => {
    let key: TextKey = 'access.result.profileSaved';
    if (written) key = written.hidden ? 'profile.saved' : 'people.saved';
    setResult({ key, name: written?.name ?? open?.person.name ?? '', good: true });
    setOpen(null);
    profiles.reload();
    reload();
  };
  const closeProfile = () => {
    setOpen(null);
    // Somebody else may have changed them meanwhile, or an answer may have been lost.
    profiles.reload();
    reload();
  };

  const about = ({ state, since, wasSent, restoreUntil }: Access) => {
    if (state === 'removed' && restoreUntil) {
      const days = { date: formatDate(since), until: formatDate(restoreUntil) };
      return text('access.removedSince', days);
    }
    if (state !== 'invited') return text('access.since', { time: moment(since) });
    return wasSent ? text('access.sentAt', { time: moment(since) }) : text('access.notSent');
  };

  return (
    <section aria-labelledby="access-title" className="flex max-w-200 flex-col gap-6">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <h2 id="access-title" className="m-0 text-3xl font-black">
          {text('access.title')}
        </h2>
        <Button
          look="primary"
          onClick={() => {
            setResult(null);
            setInviting(true);
          }}
          testId="access-invite"
          className="ml-auto"
        >
          {text('access.invite')}
        </Button>
      </div>
      <p className="m-0 text-md font-medium">{text('access.text')}</p>
      {result && (
        <div ref={resultRef} tabIndex={-1} className="focus:outline-none">
          <Message kind={result.good ? 'info' : 'error'} testId="access-result">
            {text(result.key, { name: result.name })}
          </Message>
        </div>
      )}
      {error && <LoadError title="access.failed" error={error} onRetry={reload} />}
      {!people && !error && <Loading />}
      {people?.length === 0 && <p className="m-0">{text('access.empty')}</p>}
      {people && people.length > 0 && (
        <ul className="m-0 list-none border border-border bg-paper px-4 py-0">
          {people.map((person) => (
            <li
              key={person.contributorId}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-border-soft py-4 last:border-b-0"
              data-testid="access-row"
            >
              <span className="flex min-w-0 flex-col gap-1">
                <strong className="text-xl font-black break-words">{person.name}</strong>
                <span className="text-meta font-medium wrap-anywhere text-text-muted">
                  {person.email}
                </span>
                <span className="text-meta font-medium" data-testid="access-state">
                  <span className="mr-2 border-2 border-ink px-2 py-0.5 font-extrabold whitespace-nowrap">
                    {text(`access.${person.state}`)}
                  </span>
                  {about(person)}
                </span>
              </span>
              <span className="flex flex-wrap gap-2.5">
                <Button
                  onClick={() => changeProfile(person)}
                  aria-label={text('access.profileNamed', { name: person.name })}
                  testId="access-profile"
                >
                  {text('access.profile')}
                </Button>
                {person.state === 'invited' && (
                  <Button
                    aria-disabled={busy}
                    onClick={() => void resend(person)}
                    aria-label={text(person.wasSent ? 'access.resendNamed' : 'access.retryNamed', {
                      name: person.name,
                    })}
                    testId="access-resend"
                  >
                    {sending === person.contributorId
                      ? text('access.sending')
                      : person.wasSent
                        ? text('access.resend')
                        : t('action.retry')}
                  </Button>
                )}
                {person.state === 'removed' ? (
                  <Button
                    aria-disabled={busy}
                    onClick={() => void restore(person)}
                    aria-label={text('access.restoreNamed', { name: person.name })}
                    testId="access-restore"
                  >
                    {text(
                      restoring === person.contributorId ? 'access.restoring' : 'access.restore',
                    )}
                  </Button>
                ) : (
                  <Button
                    aria-disabled={busy}
                    onClick={() => {
                      if (busy) return;
                      setResult(null);
                      setRemoving(person);
                    }}
                    aria-label={text('access.removeNamed', { name: person.name })}
                    testId="access-remove"
                  >
                    {text('access.remove')}
                  </Button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      {inviting && (
        <InviteDialog
          profiles={profiles.data ?? []}
          onClose={() => {
            setInviting(false);
            // An answer may have been lost, and the person is then in the list all the same.
            reload();
          }}
          onRestore={(person) => {
            setInviting(false);
            void restore(person);
          }}
          onDone={(outcome, name, profile) => {
            setInviting(false);
            if (profile) profiles.reload();
            if (profile?.saved !== false) return say(outcome, name);
            say(outcome === 'sent' ? 'profileFailed' : 'profileFailedNotSent', name);
            const { contributorId, unsaved } = profile;
            if (unsaved) setOpen({ person: { contributorId, name }, unsaved });
          }}
        />
      )}
      {removing && (
        <RemoveAccessDialog
          person={removing}
          onDone={(outcome) => void changed(outcome, removing.name)}
          onClose={() => {
            setRemoving(null);
            reload();
          }}
        />
      )}
      {open &&
        (open.profile || open.unsaved ? (
          <ContributorDialog
            person={open.person}
            contributor={open.profile}
            unsaved={open.unsaved}
            onSaved={profileSaved}
            onClose={closeProfile}
            onOther={
              open.profile && open.mayChangeProfile
                ? () => setOpen({ person: open.person })
                : undefined
            }
          />
        ) : (
          <ProfileDialog
            person={open.person}
            profiles={profiles.data ?? []}
            onSaved={profileSaved}
            onClose={closeProfile}
          />
        ))}
    </section>
  );
}
