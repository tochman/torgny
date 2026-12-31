import { useId } from 'react';
import type { EditorialContributor } from './model';
import { useTexts } from './texts';
import { ChoiceField } from './WritingParts';

export type ProfileWay = 'later' | 'existing' | 'new';

export interface ProfileChoiceProps<Way extends ProfileWay> {
  ways: readonly Way[];
  way: Way;
  onWay: (way: Way) => void;
  /** Every profile; those that somebody has, and Torgny's own, cannot be chosen (decisions BR4.4). */
  profiles: EditorialContributor[];
  profileId: string;
  onProfile: (id: string) => void;
  error?: string;
}

/** How a contributor gets a profile: one that exists, a new one, or later (US5.2). */
export function ProfileChoice<Way extends ProfileWay>({
  ways,
  way,
  onWay,
  profiles,
  profileId,
  onProfile,
  error,
}: ProfileChoiceProps<Way>) {
  const { text } = useTexts();
  const name = useId();
  const free = profiles.filter((profile) => profile.free);
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0">
      <legend className="mb-1.5 p-0 text-base font-extrabold">{text('invite.profile')}</legend>
      {ways.map((value) => (
        <label key={value} className="flex min-h-9 items-center gap-2.5 text-base font-medium">
          <input
            type="radio"
            name={name}
            checked={way === value}
            onChange={() => onWay(value)}
            className="h-5.5 w-5.5 shrink-0 accent-ink"
            data-testid={`profile-${value}`}
          />
          {text(`invite.profile.${value}`)}
        </label>
      ))}
      {way === 'existing' &&
        (free.length === 0 ? (
          <p className="m-0 text-base font-medium" data-testid="profile-none">
            {text('invite.noFree')}
          </p>
        ) : (
          <ChoiceField
            label={text('invite.chooseProfile')}
            name="profile"
            errors={error ? [error] : []}
            value={profileId}
            options={free.map((profile) => ({ value: profile.id, label: profile.name }))}
            empty={text('invite.chooseProfile')}
            onChoose={onProfile}
            testId="profile-choose"
          />
        ))}
    </fieldset>
  );
}
