import { type FormEvent, useState } from 'react';
import { connectProfile } from '../resources/accessResource';
import { ContributorDialog } from './ContributorDialog';
import { Dialog } from './Dialog';
import { fieldId } from './fieldProblems';
import type { EditorialContributor } from './model';
import { ProfileChoice } from './ProfileChoice';
import { useSession } from './sessionContext';
import { type TextKey, useTexts } from './texts';
import { Button, Message } from './ui';

export interface ProfileDialogProps {
  person: { contributorId: string; name: string };
  profiles: EditorialContributor[];
  /** With the profile when it was written here, and without when one that exists was chosen. */
  onSaved: (written?: EditorialContributor) => void;
  onClose: () => void;
}

/** Gives a contributor without a profile one that nobody has, or a new one (US5.2). */
export function ProfileDialog({ person, profiles, onSaved, onClose }: ProfileDialogProps) {
  const { text } = useTexts();
  const { run } = useSession();
  const [way, setWay] = useState<'existing' | 'new'>('existing');
  const [profileId, setProfileId] = useState('');
  const [error, setError] = useState('');
  const [writing, setWriting] = useState(false);
  const [working, setWorking] = useState(false);
  const [failure, setFailure] = useState<TextKey | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (working) return;
    setFailure(null);
    if (way === 'new') return setWriting(true);
    if (!profileId) {
      setError(text('invite.profileMissing'));
      document.getElementById(fieldId('profile'))?.focus();
      return;
    }
    setWorking(true);
    const result = await run(connectProfile(person.contributorId, profileId));
    setWorking(false);
    if (!result.ok) return setFailure('people.saveFailed');
    switch (result.data) {
      case 'done':
        return onSaved();
      case 'profile_taken':
        setError(text('profile.taken'));
        document.getElementById(fieldId('profile'))?.focus();
        return;
      case 'has_texts':
        return setFailure('profile.hasTexts');
      case 'not_found':
        return setFailure('people.saveFailed');
    }
  };

  if (writing) return <ContributorDialog person={person} onSaved={onSaved} onClose={onClose} />;
  const nothingToChoose = way === 'existing' && !profiles.some(({ free }) => free);
  return (
    <Dialog
      title={text('profile.title', { name: person.name })}
      onClose={onClose}
      testId="profile-dialog"
    >
      <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4.5">
        <ProfileChoice
          ways={['existing', 'new']}
          way={way}
          onWay={(next) => {
            setWay(next);
            setError('');
            setFailure(null);
          }}
          profiles={profiles}
          profileId={profileId}
          onProfile={(id) => {
            setProfileId(id);
            setError('');
          }}
          error={error}
        />
        {failure && (
          <Message kind="error" testId="profile-failure">
            {text(failure)}
          </Message>
        )}
        <div className="flex flex-wrap gap-3">
          <Button onClick={onClose} testId="profile-cancel">
            {text('tool.cancel')}
          </Button>
          <Button
            type="submit"
            look="primary"
            disabled={working || nothingToChoose}
            testId="profile-save"
          >
            {text(working ? 'people.saving' : way === 'new' ? 'profile.next' : 'profile.connect')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
