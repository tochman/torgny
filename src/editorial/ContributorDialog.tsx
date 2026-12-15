import { type FormEvent, useState } from 'react';
import { LANGUAGES } from '../domain/article';
import { useT } from '../i18n/language';
import { saveContributor } from '../resources/editorialResource';
import { Dialog } from './Dialog';
import { useFieldErrors } from './fieldProblems';
import { ImageUpload } from './ImageUpload';
import type { ContributorContent, EditorialContributor, Problem } from './model';
import { useSession } from './sessionContext';
import { proposeSlug } from './slug';
import { type TextKey, useTexts } from './texts';
import { Button, Field, Message, ProblemList, inputClass, textareaClass } from './ui';

const EMPTY: ContributorContent = {
  name: '',
  role: '',
  language: 'sv',
  bio: '',
  topics: [],
  portraitUrl: '',
  portraitAlt: '',
};

export interface ContributorDialogProps {
  /** Left out to add a new one. */
  contributor?: EditorialContributor;
  onSaved: (contributor: EditorialContributor) => void;
  onClose: () => void;
}

/** Adds or changes a contributor (FR8). Readers see it as soon as it is saved (FR8.2). */
export function ContributorDialog({ contributor, onSaved, onClose }: ContributorDialogProps) {
  const t = useT();
  const { text } = useTexts();
  const { run } = useSession();
  // Made once, so that trying again after a lost answer does not add somebody twice.
  const [id] = useState(() => contributor?.id ?? crypto.randomUUID());
  const [content, setContent] = useState<ContributorContent>(contributor ?? EMPTY);
  const [topics, setTopics] = useState((contributor?.topics ?? []).join(', '));
  const [changed, setChanged] = useState(false);
  const [working, setWorking] = useState(false);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [failure, setFailure] = useState<TextKey | null>(null);
  const errorsOf = useFieldErrors(problems);

  const change = (part: Partial<ContributorContent>) => {
    setContent((now) => ({ ...now, ...part }));
    setChanged(true);
  };

  const close = () => {
    if (!changed || window.confirm(text('tool.leave'))) onClose();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    // The dialog can be shown from the writing page: this is not a change of the article.
    event.stopPropagation();
    if (working) return;
    setWorking(true);
    setProblems([]);
    setFailure(null);
    const result = await run(
      saveContributor({
        id,
        updatedAt: contributor?.updatedAt ?? null,
        slug: proposeSlug(content.name, 'skribent'),
        content: {
          ...content,
          topics: topics
            .split(',')
            .map((topic) => topic.trim())
            .filter(Boolean),
        },
      }),
    );
    setWorking(false);
    if (!result.ok) setFailure('people.saveFailed');
    else if (result.data.outcome === 'saved') onSaved(result.data.contributor);
    else if (result.data.outcome === 'problems') setProblems(result.data.problems);
    else setFailure(result.data.outcome === 'conflict' ? 'people.conflict' : 'people.saveFailed');
  };

  const textInput = (name: 'name' | 'role' | 'portraitAlt', fieldName: string) => ({
    value: content[name],
    onChange: (event: { target: { value: string } }) => change({ [name]: event.target.value }),
    className: inputClass,
    'data-testid': `contributor-${fieldName}`,
  });

  return (
    <Dialog
      title={
        contributor ? text('people.changeNamed', { name: contributor.name }) : text('people.add')
      }
      onClose={close}
      testId="contributor-dialog"
    >
      <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4.5">
        <Message kind="info" testId="contributor-public">
          {text('people.public')}
        </Message>
        <Field label={text('people.name')} name="name" errors={errorsOf('name')}>
          {(control) => <input {...control} {...textInput('name', 'name')} />}
        </Field>
        <p className="m-0 text-meta font-medium break-words text-text-muted">
          {text('people.address', {
            address: `/skribenter/${contributor?.slug ?? proposeSlug(content.name, '…')}`,
          })}
          {!contributor && ` ${text('people.addressNew')}`}
        </p>
        <Field label={text('people.role')} name="role" errors={errorsOf('role')}>
          {(control) => <input {...control} {...textInput('role', 'role')} />}
        </Field>
        <Field label={text('people.bio')} name="bio" errors={errorsOf('bio')}>
          {(control) => (
            <textarea
              {...control}
              rows={4}
              value={content.bio}
              onChange={(event) => change({ bio: event.target.value })}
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
              value={topics}
              onChange={(event) => {
                setTopics(event.target.value);
                setChanged(true);
              }}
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
                change({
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
          onChange={(portraitUrl) => change({ portraitUrl })}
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
            {(control) => <input {...control} {...textInput('portraitAlt', 'portrait-alt')} />}
          </Field>
        )}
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
            {text(working ? 'people.saving' : 'people.save')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
