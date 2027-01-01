import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ok } from '../domain/article';
import { useLanguage } from '../i18n/language';
import { getRecords } from '../resources/accessResource';
import { DeclinedText } from './DeclinedTextPage';
import { DeleteForGood } from './DeleteForGood';
import { LIST_PATH, type PlaceState } from './paths';
import { Records } from './Records';
import { useTexts } from './texts';
import { Button, LoadError, Loading, Message, PageTitle } from './ui';
import { useLoaded } from './useLoaded';

/**
 * A text that has been accepted, and that its contributor has now: who has it and what was decided before, and never
 * the text itself (after BR4.8), but for a declined one (leaving BR4.3). An administrator can delete one that has been
 * public (leaving BR4.1). Also says when there is no such article.
 */
export function HeldTextPage({
  id,
  onLoad,
}: {
  id: string;
  /** The editors have the text after all. */
  onLoad: () => void;
}) {
  const { formatDate } = useLanguage();
  const { text } = useTexts();
  const navigate = useNavigate();
  const request = useCallback(async () => {
    const answer = await getRecords(id);
    return answer.ok ? ok({ held: answer.data }) : answer;
  }, [id]);
  const { data, error, reload } = useLoaded(request);
  if (error) return <LoadError title="edit.failed" error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (!data.held) {
    return (
      <Message kind="error" testId="article-not-found">
        {text('edit.notFound')}
      </Message>
    );
  }

  const { headline, contributorState, records, revision, oncePublic, editorsFrom, deletedOn } =
    data.held;
  const name = data.held.contributorName || text('person.former');
  if (
    contributorState !== 'working' &&
    contributorState !== 'returned' &&
    contributorState !== 'declined' &&
    contributorState !== 'left'
  ) {
    return (
      <Message kind="info" testId="held-here">
        <p className="m-0 mb-3">{text('held.here')}</p>
        <Button onClick={onLoad} testId="held-load">
          {text('conflict.load')}
        </Button>
      </Message>
    );
  }
  const titles = {
    working: 'held.title',
    returned: 'inbox.returned',
    declined: 'inbox.declined',
    left: 'held.leftTitle',
  } as const;
  const shownHeadline = (
    <p className="m-0 text-xl font-black wrap-anywhere" data-testid="held-headline">
      {headline}
    </p>
  );
  const day = deletedOn ?? editorsFrom;
  const kept = oncePublic ? 'held.leftPublic' : 'held.leftAccepted';
  const later =
    contributorState === 'left'
      ? text(deletedOn ? 'held.leftDeleted' : kept, { date: day ? formatDate(day) : '–' })
      : text('held.later');
  return (
    <div className="flex max-w-200 flex-col gap-6" data-testid="held-text">
      <PageTitle>{text(titles[contributorState], { name })}</PageTitle>
      {contributorState === 'declined' ? (
        <DeclinedText id={id}>{shownHeadline}</DeclinedText>
      ) : (
        <>
          {shownHeadline}
          <p className="m-0 text-base font-medium">{later}</p>
        </>
      )}
      <section aria-labelledby="records-title" className="flex flex-col gap-2.5">
        <h2 id="records-title" className="m-0 text-2xl font-black">
          {text('records.title')}
        </h2>
        <Records records={records} changes={data.held.changes} />
      </section>
      {data.held.canDelete && revision !== undefined && (
        <DeleteForGood
          article={{
            id,
            revision,
            headline,
            contributorState,
            writer: data.held.hasAccess ? name : undefined,
          }}
          onDeleted={(imagesLeft) => {
            const state: PlaceState = { deleted: imagesLeft ? 'images_left' : 'done' };
            void navigate(LIST_PATH, { state });
          }}
          onConflict={reload}
        />
      )}
    </div>
  );
}
