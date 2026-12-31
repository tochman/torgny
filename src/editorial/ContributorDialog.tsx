import { type FormEvent, useState } from 'react';
import { LANGUAGES } from '../domain/article';
import { useT } from '../i18n/language';
import { saveProfile } from '../resources/accessResource';
import { saveContributor } from '../resources/editorialResource';
import { Dialog } from './Dialog';
import { useFieldErrors } from './fieldProblems';
import { ImageUpload } from './ImageUpload';
import type { ContributorContent, EditorialContributor, Problem } from './model';
import { useSession } from './sessionContext';
import { proposeSlug } from './slug';
import { EMPTY_PROFILE, type UnsavedProfile, profileToSave } from './profile';
import { type TextKey, useTexts } from './texts';
import { Button, Field, Message, ProblemList, inputClass, textareaClass } from './ui';

/** The fields of a profile, but for the name. */
export function ProfileFields({
  content,
  onChange,
  problems,
}: {
  content: ContributorContent;
  onChange: (part: Partial<ContributorContent>) => void;
  problems: Problem[];
}) {
  const t = useT();
  const { text } = useTexts();
  const errorsOf = useFieldErrors(problems);
  return (
    <>
      <Field label={text('people.role')} name="role" errors={errorsOf('role')}>
        {(control) => (
          <input
            {...control}
            value={content.role}
            onChange={(event) => onChange({ role: event.target.value })}
            className={inputClass}
            data-testid="contributor-role"
          />
        )}
      </Field>
      <Field label={text('people.bio')} name="bio" errors={errorsOf('bio')}>
        {(control) => (
          <textarea
            {...control}
            rows={4}
            value={content.bio}
            onChange={(event) => onChange({ bio: event.target.value })}
            className={textareaClass}
            data-testid="contributor-bio"
          />
        )}
      </Field>
      <Field
        label={text('people.topics')}
        name="topics"
        hint={text('people.topicsHint')}
        errors={errorsOf('topics')}
      >
        {(control) => (
          <input
            {...control}
            value={content.topics.join(',')}
            onChange={(event) => onChange({ topics: event.target.value.split(',') })}
            className={inputClass}
            data-testid="contributor-topics"
          />
        )}
      </Field>
      <Field label={text('people.language')}>
        {(control) => (
          <select
            {...control}
            value={content.language}
            onChange={(event) =>
              onChange({
                language: LANGUAGES.find((value) => value === event.target.value) ?? 'sv',
              })
            }
            className={inputClass}
            data-testid="contributor-language"
          >
            {LANGUAGES.map((value) => (
              <option key={value} value={value}>
                {t(`language.${value}`)}
              </option>
            ))}
          </select>
        )}
      </Field>
      <ImageUpload
        label={text('people.portrait')}
        name="portrait_url"
        url={content.portraitUrl}
        onChange={(portraitUrl) => onChange({ portraitUrl })}
        errors={errorsOf('portrait_url')}
        testId="contributor-portrait"
      />
      {content.portraitUrl && (
        <Field
          label={text('image.alt')}
          name="portrait_alt"
          hint={text('edit.altHint')}
          errors={errorsOf('portrait_alt')}
        >
          {(control) => (
            <input
              {...control}
              value={content.portraitAlt}
              onChange={(event) => onChange({ portraitAlt: event.target.value })}
              className={inputClass}
              data-testid="contributor-portrait-alt"
            />
          )}
        </Field>
      )}
    </>
  );
}

export interface ContributorDialogProps {
  /** Left out to add a new one. */
  contributor?: EditorialContributor;
  /** Whose profile it is. Left out for people who do not write in the tool. */
  person?: { contributorId: string; name: string };
  unsaved?: UnsavedProfile;
  onSaved: (contributor: EditorialContributor) => void;
  onClose: () => void;
  /** Leads to choosing another profile for the person, while that is possible (pictures BR7.2). */
  onOther?: () => void;
}

/**
 * Adds or changes a contributor (FR8). Readers see it as soon as it is saved (FR8.2), but for the profile of
 * somebody whose first text is not public yet (decisions BR4.1).
 */
export function ContributorDialog({
  contributor,
  person,
  unsaved,
  onSaved,
  onClose,
  onOther,
}: ContributorDialogProps) {
  const { text } = useTexts();
  const { run } = useSession();
  // Made once, so that trying again after a lost answer does not add somebody twice.
  const [id] = useState(() => contributor?.id ?? unsaved?.id ?? crypto.randomUUID());
  const [content, setContent] = useState<ContributorContent>(() => {
    if (unsaved) return unsaved.content;
    if (!contributor) return { ...EMPTY_PROFILE, name: person?.name ?? '' };
    return { ...contributor, topics: contributor.topics.join(', ').split(',') };
  });
  const [changed, setChanged] = useState(unsaved !== undefined);
  const [working, setWorking] = useState(false);
  const [problems, setProblems] = useState<Problem[]>(unsaved?.problems ?? []);
  const [failure, setFailure] = useState<TextKey | null>(null);
  const errorsOf = useFieldErrors(problems);
  const isHidden = contributor ? contributor.hidden : person !== undefined;

  const change = (part: Partial<ContributorContent>) => {
    setContent((now) => ({ ...now, ...part }));
    setChanged(true);
  };

  const leave = (next: () => void) => {
    if (!changed || window.confirm(text('tool.leave'))) next();
  };
  const close = () => leave(onClose);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    // The dialog can be shown from the writing page: this is not a change of the article.
    event.stopPropagation();
    if (working) return;
    setWorking(true);
    setProblems([]);
    setFailure(null);
    const request = profileToSave(id, contributor?.updatedAt ?? null, content);
    const result = await run(
      person ? saveProfile(person.contributorId, request) : saveContributor(request),
    );
    setWorking(false);
    if (!result.ok) return setFailure('people.saveFailed');
    switch (result.data.outcome) {
      case 'saved':
        return onSaved(result.data.contributor);
      case 'problems':
        return setProblems(result.data.problems);
      case 'conflict':
        return setFailure('people.conflict');
      case 'has_texts':
        return setFailure('profile.hasTexts');
      case 'not_found':
        return setFailure('people.saveFailed');
    }
  };

  let title = text('people.add');
  if (person) title = text('profile.title', { name: person.name });
  else if (contributor) title = text('people.changeNamed', { name: contributor.name });
  return (
    <Dialog title={title} onClose={close} testId="contributor-dialog">
      <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4.5">
        <Message kind="info" testId="contributor-public">
          {text(isHidden ? 'profile.hidden' : 'people.public')}
        </Message>
        {onOther && (
          <Button onClick={() => leave(onOther)} testId="profile-other" className="self-start">
            {text('profile.other')}
          </Button>
        )}
        <Field
          label={text('people.name')}
          name="name"
          hint={person && text('invite.nameHint')}
          errors={errorsOf('name')}
        >
          {(control) => (
            <input
              {...control}
              value={content.name}
              onChange={(event) => change({ name: event.target.value })}
              className={inputClass}
              data-testid="contributor-name"
            />
          )}
        </Field>
        <p className="m-0 text-meta font-medium break-words text-text-muted">
          {text('people.address', {
            address: `/skribenter/${contributor?.slug ?? proposeSlug(content.name, '…')}`,
          })}
          {!contributor && ` ${text('people.addressNew')}`}
        </p>
        <ProfileFields content={content} onChange={change} problems={problems} />
        <ProblemList problems={problems} />
        {failure && (
          <Message kind="error" testId="contributor-failure">
            {text(failure)}
          </Message>
        )}
        <div className="flex flex-wrap gap-3">
          <Button onClick={close} testId="contributor-cancel">
            {text('tool.cancel')}
          </Button>
          <Button type="submit" look="primary" disabled={working} testId="contributor-save">
            {text(working ? 'people.saving' : isHidden ? 'profile.save' : 'people.save')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
