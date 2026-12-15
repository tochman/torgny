import { useState } from 'react';
import { listEditorialContributors } from '../resources/editorialResource';
import { ContributorDialog } from './ContributorDialog';
import type { EditorialContributor } from './model';
import { useTexts } from './texts';
import { Button, LoadError, Loading, Message, PageTitle } from './ui';
import { useLoaded } from './useLoaded';

type Open = { contributor?: EditorialContributor } | null;

/** The contributors, to add and change (FR8). */
export function ContributorsPage() {
  const { text } = useTexts();
  const { data: contributors, error, reload } = useLoaded(listEditorialContributors);
  const [open, setOpen] = useState<Open>(null);
  const [savedName, setSavedName] = useState('');

  const show = (next: Open) => {
    setSavedName('');
    setOpen(next);
  };

  return (
    <div className="flex max-w-200 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle>{text('people.title')}</PageTitle>
        <Button look="primary" onClick={() => show({})} testId="contributor-add">
          {text('people.add')}
        </Button>
      </div>
      <p className="m-0 text-md font-medium">{text('people.public')}</p>
      {savedName && (
        <Message kind="info" testId="contributor-saved">
          {text('people.saved', { name: savedName })}
        </Message>
      )}
      {error && <LoadError title="people.failed" error={error} onRetry={reload} />}
      {!contributors && !error && <Loading />}
      {contributors?.length === 0 && <p className="m-0">{text('people.empty')}</p>}
      {contributors && contributors.length > 0 && (
        <ul className="m-0 list-none border-t-2 border-border p-0">
          {contributors.map((contributor) => (
            <li
              key={contributor.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-border py-4"
              data-testid="contributor-row"
            >
              <span className="flex min-w-0 flex-col">
                <strong className="text-xl font-black break-words">{contributor.name}</strong>
                <span className="text-meta font-medium text-text-muted">{contributor.role}</span>
              </span>
              <Button
                onClick={() => show({ contributor })}
                aria-label={text('people.changeNamed', { name: contributor.name })}
                testId="contributor-change"
              >
                {text('people.change')}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {open && (
        <ContributorDialog
          contributor={open.contributor}
          onClose={() => {
            setOpen(null);
            // Somebody else may have changed the list meanwhile.
            reload();
          }}
          onSaved={({ name }) => {
            setOpen(null);
            setSavedName(name);
            reload();
          }}
        />
      )}
    </div>
  );
}
