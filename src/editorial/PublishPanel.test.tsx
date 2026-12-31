import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  makeEditorialArticle,
  makeRecord,
  makeSubmission,
  makeWrittenDraft,
} from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { PublishPanelProps } from './PublishPanel';

const resource = vi.hoisted(() => ({
  getEditorialArticle: vi.fn(),
  publishArticle: vi.fn(),
  unpublishArticle: vi.fn(),
  discardChanges: vi.fn(),
}));
vi.mock('../resources/editorialResource', () => resource);
const { PublishPanel } = await import('./PublishPanel');

const draft = makeEditorialArticle({ revision: 3 });
const scheduled = makeEditorialArticle({
  revision: 3,
  state: 'scheduled',
  publishedAt: '2026-12-24T14:00:00Z',
});
const published = makeEditorialArticle({
  revision: 3,
  state: 'published',
  publishedAt: '2026-12-01T07:00:00Z',
  slugLocked: true,
});

function show(props: Partial<PublishPanelProps> = {}) {
  const article = props.article === undefined ? draft : props.article;
  const all: PublishPanelProps = {
    article,
    content: draft.content,
    hasUnsaved: false,
    busy: false,
    save: vi.fn(() => Promise.resolve(makeEditorialArticle({ revision: 4 }))),
    onChanged: vi.fn(),
    onProblems: vi.fn(),
    onConflict: vi.fn(),
    onWorking: vi.fn(),
    ...props,
  };
  renderAsEditor(<PublishPanel {...all} />);
  return all;
}
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));
const done = (article = published) => answered({ outcome: 'done', article });

function chooseTime(date: string, time: string) {
  fireEvent.change(screen.getByLabelText('Datum'), { target: { value: date } });
  fireEvent.change(screen.getByLabelText('Klockslag (svensk tid)'), { target: { value: time } });
}

describe('publishing (FR7)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers({ now: new Date('2026-12-15T12:00:00Z'), toFake: ['Date'] });
  });
  afterEach(() => vi.useRealTimers());

  it('publishes a saved draft now (FR7.3)', async () => {
    resource.publishArticle.mockImplementation(() => done());
    const { save, onChanged } = show();
    await press('Publicera nu');
    expect(save).not.toHaveBeenCalled();
    expect(resource.publishArticle).toHaveBeenCalledWith('a-1', 3, 'publish', undefined);
    expect(onChanged).toHaveBeenCalledWith(published, false);
    expect(screen.getByTestId('publish-message')).toHaveTextContent('Artikeln är publicerad.');
  });

  it('saves first, and publishes the revision that was saved', async () => {
    resource.publishArticle.mockImplementation(() => done());
    show({ hasUnsaved: true });
    await press('Publicera nu');
    await waitFor(() =>
      expect(resource.publishArticle).toHaveBeenCalledWith('a-1', 4, 'publish', undefined),
    );
  });

  it('does not publish when saving fails (FR7.9)', async () => {
    show({ article: null, hasUnsaved: true, save: () => Promise.resolve(null) });
    await press('Publicera nu');
    expect(resource.publishArticle).not.toHaveBeenCalled();
  });

  it('lists everything that is missing at once, and sends nothing (FR7.1)', async () => {
    const { onProblems, save } = show({
      content: { ...draft.content, body: '', language: '', sections: [] },
      hasUnsaved: true,
    });
    await press('Publicera nu');
    expect(onProblems).toHaveBeenCalledWith([
      { field: 'body', reason: 'missing' },
      { field: 'language', reason: 'missing' },
      { field: 'sections', reason: 'missing' },
    ]);
    expect(save).not.toHaveBeenCalled();
  });

  it('passes on what the database refuses (FR7.2, FR3.8)', async () => {
    const problems = [{ field: 'origin', reason: 'protected' }];
    const conflict = { outcome: 'conflict', changedAt: '2026-12-01T07:00:00Z' };
    resource.publishArticle.mockImplementationOnce(() =>
      answered({ outcome: 'problems', problems }),
    );
    resource.publishArticle.mockImplementationOnce(() => answered(conflict));
    const { onProblems, onConflict, onChanged } = show();
    await press('Publicera nu');
    await waitFor(() => expect(onProblems).toHaveBeenCalledWith(problems));
    await press('Publicera nu');
    await waitFor(() => expect(onConflict).toHaveBeenCalledWith(conflict));
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('points out a missing photo credit, but publishes (FR5.3)', async () => {
    resource.publishArticle.mockImplementation(() => done());
    show({ content: { ...draft.content, leadImageUrl: '/a.webp', leadImageAlt: 'A' } });
    expect(screen.getByTestId('credit-missing')).toHaveTextContent('Bilder utan fotobyline: 1.');
    await press('Publicera nu');
    expect(resource.publishArticle).toHaveBeenCalledOnce();
  });

  it('schedules in Swedish time (FR7.3)', async () => {
    resource.publishArticle.mockImplementation(() => done(scheduled));
    show();
    await press('Välj tid');
    chooseTime('2026-12-24', '15:00');
    await press('Schemalägg');
    expect(resource.publishArticle).toHaveBeenCalledWith(
      'a-1',
      3,
      'schedule',
      '2026-12-24T14:00:00.000Z',
    );
    expect(await screen.findByText('Artikeln är schemalagd.')).toBeInTheDocument();
  });

  it.each([
    ['', '15:00', 'Fyll i både datum och klockslag.'],
    ['2026-12-15', '12:59', 'Välj en tid som inte har passerat.'],
    ['2027-03-28', '02:30', 'Det klockslaget finns inte'],
  ])('refuses the time "%s %s" (FR7.3)', async (date, time, message) => {
    show();
    await press('Välj tid');
    chooseTime(date, time);
    await press('Schemalägg');
    expect(screen.getByLabelText('Datum')).toHaveAccessibleDescription(
      expect.stringContaining(message),
    );
    expect(resource.publishArticle).not.toHaveBeenCalled();
  });

  it('changes the time of a scheduled article without sending its text (FR7.5)', async () => {
    resource.publishArticle.mockImplementation(() => done(scheduled));
    const { save } = show({ article: scheduled, hasUnsaved: true });
    expect(screen.getByTestId('publish-state')).toHaveTextContent(
      '24 december 2026 kl. 15:00, svensk tid',
    );
    expect(screen.getByTestId('publish-state')).toHaveTextContent(
      'Den schemalagda versionen är äldre',
    );
    await press('Ändra tid');
    expect(screen.getByLabelText('Datum')).toHaveValue('2026-12-24');
    chooseTime('2026-12-25', '08:00');
    await press('Spara ny tid');
    expect(resource.publishArticle).toHaveBeenCalledWith(
      'a-1',
      3,
      'reschedule',
      '2026-12-25T07:00:00.000Z',
    );
    expect(save).not.toHaveBeenCalled();
  });

  it('updates, publishes or withdraws a scheduled article (FR7.5)', async () => {
    resource.publishArticle.mockImplementation(() => done(scheduled));
    resource.unpublishArticle.mockImplementation(() => done(draft));
    show({ article: { ...scheduled, hasChanges: true } });
    await press('Uppdatera den schemalagda versionen');
    await waitFor(() =>
      expect(resource.publishArticle).toHaveBeenLastCalledWith('a-1', 3, 'update', undefined),
    );
    await press('Publicera nu');
    await waitFor(() =>
      expect(resource.publishArticle).toHaveBeenLastCalledWith('a-1', 3, 'publish', undefined),
    );
    await press('Gör till utkast igen');
    expect(resource.unpublishArticle).toHaveBeenCalledWith('a-1', 3);
  });

  it('publishes changes to a published article, and offers no new time (FR7.6, FR7.7)', async () => {
    resource.publishArticle.mockImplementation(() => done());
    show({ article: { ...published, hasChanges: true } });
    expect(screen.getByTestId('publish-state')).toHaveTextContent(
      'Läsarna ser inte de senaste ändringarna än.',
    );
    expect(screen.queryByRole('button', { name: 'Välj tid' })).not.toBeInTheDocument();
    await press('Publicera ändringar');
    expect(resource.publishArticle).toHaveBeenCalledWith('a-1', 3, 'update', undefined);
    expect(await screen.findByText('Ändringarna är publicerade.')).toBeInTheDocument();
  });

  it('discards changes and unpublishes only after a question (FR7.6, FR7.8)', async () => {
    resource.discardChanges.mockImplementation(() => done());
    resource.unpublishArticle.mockImplementation(() => done(draft));
    const { onChanged } = show({ article: { ...published, hasChanges: true } });
    await press('Ta bort ändringarna');
    await userEvent.click(screen.getByTestId('confirm-cancel'));
    expect(resource.discardChanges).not.toHaveBeenCalled();
    await press('Ta bort ändringarna');
    await userEvent.click(screen.getByTestId('confirm-ok'));
    expect(resource.discardChanges).toHaveBeenCalledWith('a-1', 3);
    await waitFor(() => expect(onChanged).toHaveBeenCalledWith(published, true));

    await press('Avpublicera');
    const dialog = screen.getByRole('dialog', { name: 'Avpublicera artikeln?' });
    expect(dialog).toHaveTextContent('Texten finns kvar som utkast.');
    await userEvent.click(within(dialog).getByTestId('confirm-ok'));
    expect(resource.unpublishArticle).toHaveBeenCalledWith('a-1', 3);
  });

  it('asks before something is published again, which gives it a new date (FR7.8)', async () => {
    resource.publishArticle.mockImplementation(() => done());
    show({ article: { ...draft, slugLocked: true } });
    await press('Publicera nu');
    expect(resource.publishArticle).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toHaveTextContent(
      'Den får ett nytt datum men behåller sin adress.',
    );
    await userEvent.click(screen.getByTestId('confirm-ok'));
    expect(resource.publishArticle).toHaveBeenCalledWith('a-1', 3, 'publish', undefined);
  });

  it('says when it failed, and that readers see the same as before (FR7.9)', async () => {
    resource.publishArticle.mockImplementation(() => failed('network'));
    resource.getEditorialArticle.mockImplementation(() => answered(draft));
    const { onChanged } = show();
    await press('Publicera nu');
    expect(await screen.findByTestId('publish-message')).toHaveTextContent(
      'Läsarna ser samma sak som förut.',
    );
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('finds out what happened when only the answer was lost (FR7.9)', async () => {
    const now = { ...published, revision: 4 };
    resource.publishArticle.mockImplementation(() => failed('network'));
    resource.getEditorialArticle.mockImplementationOnce(() => answered(now));
    const { onChanged, onConflict } = show();
    await press('Publicera nu');
    await waitFor(() => expect(onChanged).toHaveBeenCalledWith(now, false));

    // Somebody else's text is not taken for one's own.
    const theirs = makeEditorialArticle({ revision: 4, savedBy: 'Erik' }, { headline: 'Annan' });
    resource.getEditorialArticle.mockImplementationOnce(() => answered(theirs));
    await press('Publicera nu');
    await waitFor(() =>
      expect(onConflict).toHaveBeenCalledWith(expect.objectContaining({ changedBy: 'Erik' })),
    );

    // Never says that nothing happened without knowing.
    resource.getEditorialArticle.mockImplementationOnce(() => failed('network'));
    await press('Publicera nu');
    expect(await screen.findByText(/osäkert om ändringen gick fram/)).toBeInTheDocument();
  });

  it('shows the right state when a scheduled article has become public meanwhile', async () => {
    resource.publishArticle.mockImplementation(() => answered({ outcome: 'state_changed' }));
    resource.getEditorialArticle.mockImplementation(() => answered(published));
    const { onChanged } = show({ article: scheduled });
    await press('Ändra tid');
    await press('Spara ny tid');
    await waitFor(() => expect(onChanged).toHaveBeenCalledWith(published, false));
    expect(screen.getByTestId('publish-message')).toHaveTextContent('Artikelns läge hade ändrats.');
  });

  it('publishes again when only the sources have changed, with nothing to discard (review FR6.2)', async () => {
    resource.publishArticle.mockImplementation(() => done());
    const { save } = show({ article: { ...published, sourcesChanged: true } });
    expect(screen.getByTestId('sources-changed')).toHaveTextContent('Källorna har ändrats.');
    expect(screen.queryByTestId('publish-discard')).not.toBeInTheDocument();
    await press('Publicera de nya källorna');
    expect(save).not.toHaveBeenCalled();
    expect(resource.publishArticle).toHaveBeenCalledWith('a-1', 3, 'update', undefined);
  });

  it('says nothing about changed sources in a draft, which readers have not seen', () => {
    show({ article: { ...draft, sourcesChanged: true } });
    expect(screen.queryByTestId('sources-changed')).not.toBeInTheDocument();
  });

  it('publishes an analysis now, but never at a chosen time (review FR4.2)', async () => {
    const problem = { field: 'analysis', reason: 'new_version' };
    resource.publishArticle.mockImplementation(() =>
      answered({ outcome: 'problems', problems: [problem] }),
    );
    const analysis = { id: 'n-1', version: 'v', sourceName: 'Riksdagsmonitor' };
    const { onProblems } = show({
      article: { ...draft, analysis },
      // The source gave no text and no author that the tool could check.
      content: { ...draft.content, headline: '', body: '', contributorId: '' },
    });
    expect(screen.queryByRole('button', { name: 'Välj tid' })).not.toBeInTheDocument();
    await press('Publicera nu');
    await waitFor(() => expect(onProblems).toHaveBeenLastCalledWith([problem]));
  });

  it('reminds of claims without support, but publishes (drafts FR4.5)', async () => {
    resource.publishArticle.mockImplementation(() => done());
    show({ article: { ...draft, draft: makeWrittenDraft({ markedClaims: 2 }) } });
    expect(screen.getByTestId('claims-marked')).toHaveTextContent(
      'Påståenden utan stöd i analysen: 2. Det hindrar inte publiceringen',
    );
    await press('Publicera nu');
    expect(resource.publishArticle).toHaveBeenCalledOnce();
  });

  it('gives what the job wrote no time before it has been published once (drafts FR4.6)', () => {
    const written = { ...draft, draft: makeWrittenDraft({ markedClaims: 0 }) };
    show({ article: written });
    expect(screen.queryByTestId('claims-marked')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Välj tid' })).not.toBeInTheDocument();
    show({ article: { ...written, slugLocked: true } });
    expect(screen.getByRole('button', { name: 'Välj tid' })).toBeInTheDocument();
  });

  it.each([
    ['time_passed', 'Välj en tid som inte har passerat.'],
    ['time_invalid', 'Välj en tid inom tio år.'],
  ])('shows the answer "%s" beside the time', async (outcome, message) => {
    resource.publishArticle.mockImplementation(() => answered({ outcome }));
    show();
    await press('Välj tid');
    chooseTime('2026-12-24', '15:00');
    await press('Schemalägg');
    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it('shows the state as a label, and the actions it is given beside Publish (US-0613 FR3.5)', () => {
    show({
      article: scheduled,
      actions: (
        <button type="button" data-testid="save">
          Spara
        </button>
      ),
    });
    const panel = screen.getByTestId('publish-panel');
    expect(within(panel).getByTestId('publish-badge')).toHaveTextContent('Schemalagd');
    expect(within(panel).getByTestId('save')).toBeInTheDocument();
    // Archiving is apart, at the bottom of the side column (FR3.6).
    expect(within(panel).queryByRole('button', { name: 'Arkivera' })).not.toBeInTheDocument();
  });
});

describe("publishing a contributor's text (US-0201)", () => {
  const waiting = makeEditorialArticle({ revision: 3, submission: makeSubmission() });
  const accepted = (article: typeof scheduled) => ({
    ...article,
    submission: makeSubmission({ state: 'accepted' }),
  });
  beforeEach(() => vi.resetAllMocks());

  it('says that it waits, and publishes with the same buttons as every article', () => {
    show({ article: waiting });
    expect(screen.getByTestId('publish-state')).toHaveTextContent('Texten väntar på beslut.');
    expect(screen.getByTestId('text-state')).toHaveTextContent('Väntar');
    expect(screen.getByTestId('publish-now')).toBeInTheDocument();
    expect(screen.getByTestId('publish-choose-time')).toBeInTheDocument();
  });

  it('can change the time, but not cancel it or take the text down (decisions BR2.10)', () => {
    show({ article: accepted(scheduled) });
    expect(screen.getByTestId('publish-choose-time')).toHaveTextContent('Ändra tid');
    expect(screen.queryByTestId('publish-unschedule')).not.toBeInTheDocument();
    cleanup();
    show({ article: accepted({ ...published, hasChanges: true }) });
    expect(screen.getByTestId('publish-discard')).toBeInTheDocument();
    expect(screen.queryByTestId('publish-unpublish')).not.toBeInTheDocument();
  });

  it('hands over what happened when somebody was first, and else says that the state is another', async () => {
    const record = makeRecord({ id: 2, kind: 'returned', by: 'Bo' });
    resource.publishArticle.mockImplementation(() =>
      answered({ outcome: 'state_changed', record }),
    );
    resource.getEditorialArticle.mockImplementation(() => answered(waiting));
    const onRecord = vi.fn(() => true);
    show({ article: waiting, onRecord });
    await press('Publicera nu');
    expect(onRecord).toHaveBeenCalledWith(record);
    expect(screen.queryByTestId('publish-message')).not.toBeInTheDocument();
    onRecord.mockReturnValue(false);
    await press('Publicera nu');
    expect(await screen.findByTestId('publish-message')).toHaveTextContent('läge hade ändrats');
  });

  it('says that something is not possible yet', async () => {
    resource.unpublishArticle.mockImplementation(() => answered({ outcome: 'not_yet' }));
    show({ article: scheduled });
    await press('Gör till utkast igen');
    expect(await screen.findByTestId('publish-message')).toHaveTextContent(
      'Det här går inte att göra med en skribents text än.',
    );
  });
});
