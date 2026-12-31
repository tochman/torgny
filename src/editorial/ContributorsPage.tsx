import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ContributorDialog } from './ContributorDialog';
import type { EditorialContributor } from './model';
import { useTexts } from './texts';
import { Button, Field, ListPage, LoadError, Loading, Message, inputClass } from './ui';
import type { Loaded } from './useLoaded';

type Open = { contributor?: EditorialContributor } | null;

/** The contributors, to find, add and change (FR8, US-0613 FR4). */
export function ContributorsPage({ loaded }: { loaded: Loaded<EditorialContributor[]> }) {
  const { text } = useTexts();
  const { data: contributors, error, reload } = loaded;
  const [open, setOpen] = useState<Open>(null);
  const [saved, setSaved] = useState<EditorialContributor | null>(null);
  // In the address, so that a link or the back button gives the same view (US-0613 FR4.2).
  const [params, setParams] = useSearchParams();
  const search = params.get('q') ?? '';

  const show = (next: Open) => {
    setSaved(null);
    setOpen(next);
  };

  const wanted = search.trim().toLocaleLowerCase('sv');
  const matching = (contributors ?? []).filter(({ name }) =>
    name.toLocaleLowerCase('sv').includes(wanted),
  );

  return (
    <div className="max-w-200">
      <ListPage
        title={text('people.title')}
        action={
          <Button look="primary" onClick={() => show({})} testId="contributor-add">
            {text('people.add')}
          </Button>
        }
        intro={<p className="m-0 text-md font-medium">{text('people.publicList')}</p>}
        filters={
          <Field label={text('people.search')}>
            {(control) => (
              <input
                {...control}
                type="search"
                value={search}
                onChange={(event) =>
                  setParams(event.target.value ? { q: event.target.value } : {}, { replace: true })
                }
                className={inputClass}
                data-testid="people-search"
              />
            )}
          </Field>
        }
      >
        {saved && (
          <Message kind="info" testId="contributor-saved">
            {text(saved.hidden ? 'profile.saved' : 'people.saved', { name: saved.name })}
          </Message>
        )}
        {error && <LoadError title="people.failed" error={error} onRetry={reload} />}
        {!contributors && !error && <Loading />}
        {contributors?.length === 0 && <p className="m-0">{text('people.empty')}</p>}
        {contributors && contributors.length > 0 && matching.length === 0 && (
          <p role="status" className="m-0 text-base font-semibold" data-testid="people-no-match">
            {text('people.noMatch')}
          </p>
        )}
        {matching.length > 0 && (
          <ul className="m-0 list-none border border-border bg-paper px-4 py-0">
            {matching.map((contributor) => (
              <li
                key={contributor.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-border-soft py-4 last:border-b-0"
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
            onSaved={(contributor) => {
              setOpen(null);
              setSaved(contributor);
              reload();
            }}
          />
        )}
      </ListPage>
    </div>
  );
}
