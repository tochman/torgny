import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import { makeChangeRow, makeOwnChangeRow, makeTextRow } from '../test/editorialFactories';
import { answered, failed, renderAsContributor } from '../test/editorialRender';
import {
  type ChangeOutcome,
  type WrittenChange,
  toChangeOutcome,
  toChangeRow,
} from './changeModel';

const resource = vi.hoisted(() => ({
  getOwnChange: vi.fn(),
  saveOwnChange: vi.fn(),
  submitOwnChange: vi.fn(),
  takeBackChange: vi.fn(),
  deleteOwnChange: vi.fn(),
  addPicture: vi.fn(),
}));
vi.mock('../resources/contributorResource', () => resource);
const prepareImage = vi.hoisted(() => vi.fn());
vi.mock('./imageFile', () => ({ prepareImage, IMAGE_TYPES: ['image/jpeg', 'image/webp'] }));
const { ChangeTextPage } = await import('./ChangeTextPage');

type Row = ReturnType<typeof makeOwnChangeRow>;
/** As the resource gives the database's answer. */
const page = (row: Row, outcome = 'done'): ChangeOutcome => toChangeOutcome({ outcome, ...row });
const none = makeOwnChangeRow(null);
const draft = makeOwnChangeRow(makeChangeRow());
const waiting = makeOwnChangeRow(makeChangeRow({ state: 'waiting' }));
const at = '2027-01-09T14:20:00Z';
const withRecord = (row: Row, kind: string, comment: string | null = null): Row => ({
  ...row,
  records: [{ kind, at, comment }],
});
const closed = makeOwnChangeRow(makeChangeRow(), {
  published: null,
  text: makeTextRow({
    state: 'draft',
    once_public: true,
    taken_down_at: at,
    change: { state: 'draft', at, closed: true },
  }),
});

const headline = () => screen.getByLabelText('Rubrik');
const click = (testId: string) => userEvent.click(screen.getByTestId(testId));
const stateNow = () => screen.getByTestId('save-state');

function Place() {
  const { pathname, state } = useLocation();
  return <output data-testid="place">{pathname + JSON.stringify(state)}</output>;
}
async function open(row: Row) {
  resource.getOwnChange.mockImplementation(() => answered(page(row)));
  renderAsContributor(
    <>
      <ChangeTextPage id="t-1" />
      <Place />
    </>,
    { path: '/redaktion/texter/t-1/andring' },
  );
  await screen.findByRole('heading', { level: 1 });
}

describe('changing a text that is published (US-0211)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.localStorage.clear();
    resource.saveOwnChange.mockImplementation(
      ({ revision, content }: { revision: number | null; content: WrittenChange }) => {
        const { explanation, ...rest } = toChangeRow(content);
        const row = { revision: (revision ?? 0) + 1, explanation, content: rest };
        return answered(page(makeOwnChangeRow(makeChangeRow(row)), 'saved'));
      },
    );
    resource.submitOwnChange.mockImplementation(() => answered(page(waiting, 'submitted')));
  });

  it('starts from what readers see, and nothing is saved by opening it (FR1.1, FR1.2)', async () => {
    await open(none);
    expect(headline()).toHaveValue('Därför behövs byn');
    expect(screen.getByLabelText('Text')).toHaveValue('Tre bibliotek har stängt.');
    expect(stateNow()).toHaveTextContent('Inte sparad än');
    expect(screen.getByTestId('as-usual')).toHaveTextContent('Läsarna ser den publicerade texten');
    expect(screen.queryByTestId('change-state')).not.toBeInTheDocument();
    expect(screen.queryByTestId('delete-change')).not.toBeInTheDocument();
    for (const name of ['Språk', 'Föreslå format', 'Föreslå sektion']) {
      expect(screen.queryByLabelText(name)).not.toBeInTheDocument();
    }
    expect(resource.saveOwnChange).not.toHaveBeenCalled();
  });

  it('saves the first time without a revision, and then over the last one', async () => {
    await open(none);
    await userEvent.type(headline(), '!');
    expect(stateNow()).toHaveTextContent('Ej sparade ändringar');
    await click('save');
    expect(stateNow()).toHaveTextContent('Sparad 9 januari 2027');
    expect(screen.getByTestId('change-state')).toHaveTextContent('Ändring ej inskickad');
    await userEvent.type(headline(), '!');
    await userEvent.keyboard('{Control>}s{/Control}');
    await waitFor(() => expect(resource.saveOwnChange).toHaveBeenCalledTimes(2));
    expect(resource.saveOwnChange.mock.calls.map(([sent]) => sent.revision)).toEqual([null, 1]);
    expect(resource.saveOwnChange.mock.calls[1]![0].content.headline).toBe('Därför behövs byn!!');
  });

  it('saves and submits, and moves to what happened (FR2.1, FR2.3)', async () => {
    await open(none);
    await userEvent.type(screen.getByLabelText('Vad har du ändrat, och varför?'), 'Fel antal.');
    await click('submit');
    const submitted = await screen.findByTestId('change-submitted');
    expect(submitted).toHaveTextContent('Ändringen är inskickad.');
    expect(resource.submitOwnChange).toHaveBeenCalledWith('c-9', 't-1', 1);
    expect(document.activeElement).toContainElement(screen.getByRole('heading', { level: 1 }));
    expect(screen.getByTestId('read-change')).toHaveTextContent('Jag räknade fel.');
    expect(screen.queryByLabelText('Rubrik')).not.toBeInTheDocument();
    expect(screen.queryByTestId('delete-change')).not.toBeInTheDocument();
  });

  it('leads to a missing explanation, and says that the change is saved (FR2.1)', async () => {
    resource.submitOwnChange.mockImplementation(() =>
      answered({ outcome: 'problems', problems: [{ field: 'explanation', reason: 'write' }] }),
    );
    await open(draft);
    await click('submit');
    expect(await screen.findByTestId('not-submitted')).toHaveTextContent(
      'Ändringen är sparad, men inte inskickad.',
    );
    expect(document.activeElement).toContainElement(screen.getByTestId('problem-list'));
    await click('problem-explanation');
    const field = screen.getByLabelText('Vad har du ändrat, och varför?');
    expect(field).toHaveFocus();
    expect(field).toHaveAccessibleDescription(/Skriv vad du har ändrat.*Högst 2 000 tecken/);
    await userEvent.type(field, '.');
    expect(screen.queryByTestId('problem-list')).not.toBeInTheDocument();
  });

  it('says when there is nothing to submit (FR2.2)', async () => {
    resource.submitOwnChange.mockImplementation(() => answered({ outcome: 'unchanged' }));
    await open(draft);
    await click('submit');
    expect(await screen.findByTestId('save-failed')).toHaveTextContent(
      'så det finns inget att skicka in',
    );
  });

  it('shows what differs from what readers see, also when the change waits (FR2.4)', async () => {
    await open(draft);
    await click('compare');
    const dialog = within(screen.getByTestId('compare-dialog'));
    expect(dialog.getByText('Tre').tagName).toBe('DEL');
    expect(dialog.getByText('Två').tagName).toBe('INS');
    expect(screen.getByTestId('compare-dialog')).toHaveTextContent('Struket:');
    expect(screen.getByTestId('compare-dialog')).toHaveTextContent(
      'Överstruket tas bort. Understruket på orange är nytt.',
    );
    await click('compare-close');
    expect(screen.getByTestId('compare')).toHaveFocus();
  });

  it('shows the comment first when it is returned, and can be submitted again (FR3.6)', async () => {
    const returned = makeOwnChangeRow(
      makeChangeRow({ state: 'returned', changed_by_editor: true }),
    );
    await open(withRecord(returned, 'returned', 'Varifrån kommer det?'));
    expect(screen.getByTestId('from-editors')).toHaveTextContent(
      /Kommentar från redaktionen.*Varifrån kommer det\?.*En redaktör har justerat ändringen/,
    );
    expect(screen.getByTestId('write-change')).toHaveTextContent(
      'Texten är publicerad som den var',
    );
    expect(screen.getByTestId('change-state')).toHaveTextContent('Ändring returnerad');
    await click('submit');
    expect(await screen.findByTestId('change-submitted')).toBeInTheDocument();
  });

  it('warns when the published text has been changed meanwhile (FR4.2)', async () => {
    await open(makeOwnChangeRow(makeChangeRow({ published_changed: true })));
    expect(screen.getByTestId('published-changed')).toHaveTextContent('Jämför innan du skickar in');
    await click('compare-changed');
    expect(screen.getByTestId('compare-dialog')).toBeInTheDocument();
  });

  it('takes the change back without a question, or says that an editor was first (FR2.3)', async () => {
    await open(waiting);
    expect(screen.getByTestId('change-state')).toHaveTextContent('Ändring väntar');
    resource.takeBackChange.mockImplementation(() =>
      answered(page(withRecord(draft, 'taken_back'), 'taken_back')),
    );
    await click('take-back');
    expect(await screen.findByTestId('change-notice')).toHaveTextContent('tillbakatagen');
    expect(document.activeElement).toContainElement(screen.getByRole('heading', { level: 1 }));
    expect(screen.getByTestId('edit-explanation')).toHaveValue('Jag räknade fel.');
  });

  it.each([
    ['published', none, 'En redaktör hann före: ändringen är publicerad.'],
    ['returned', draft, 'En redaktör hann före: ändringen är returnerad.'],
    ['closed', closed, 'En redaktör hann före: texten är avpublicerad.'],
  ])('says what an editor did first: %s', async (kind, row, words) => {
    await open(waiting);
    resource.takeBackChange.mockImplementation(() =>
      answered(page(withRecord(row, kind), 'state_changed')),
    );
    await click('take-back');
    expect(await screen.findByTestId('change-notice')).toHaveTextContent(words);
  });

  it('looks before it says that taking back failed', async () => {
    await open(waiting);
    resource.takeBackChange.mockImplementation(() => failed('network'));
    await click('take-back');
    expect(await screen.findByTestId('take-back-failed')).toHaveTextContent('togs inte tillbaka');
    resource.getOwnChange.mockImplementation(() => answered(page(withRecord(draft, 'taken_back'))));
    await click('take-back');
    expect(await screen.findByTestId('change-notice')).toHaveTextContent('tillbakatagen');
  });

  it('asks before the change is deleted, and then goes to the text (FR1.5)', async () => {
    await open(draft);
    await click('delete-change');
    expect(screen.getByTestId('delete-change-dialog')).toHaveTextContent(
      'Den publicerade texten ligger kvar som den är.',
    );
    await click('delete-cancel');
    expect(resource.deleteOwnChange).not.toHaveBeenCalled();
    await click('delete-change');
    resource.deleteOwnChange.mockImplementation(() => failed('network'));
    await click('delete-confirm');
    expect(await screen.findByTestId('delete-failed')).toHaveTextContent('är inte raderad');
    resource.deleteOwnChange.mockImplementation(() => answered({ outcome: 'deleted' }));
    await click('delete-confirm');
    expect(resource.deleteOwnChange).toHaveBeenLastCalledWith('c-9', 't-1', 1);
    await waitFor(() =>
      expect(screen.getByTestId('place')).toHaveTextContent(
        '/redaktion/texter/t-1{"changeDeleted":true}',
      ),
    );
  });

  it('does not delete a newer version than the one that was asked about', async () => {
    await open(draft);
    await click('delete-change');
    const newer = makeOwnChangeRow(makeChangeRow({ revision: 2 }));
    resource.getOwnChange.mockImplementation(() => answered(page(newer)));
    resource.deleteOwnChange.mockImplementation(() =>
      answered({ outcome: 'conflict', changedAt: at }),
    );
    await click('delete-confirm');
    expect(await screen.findByTestId('conflict')).toHaveTextContent('Det finns en nyare version');
    expect(screen.queryByTestId('delete-change-dialog')).not.toBeInTheDocument();
  });

  it('keeps what is written when the change was saved somewhere else (FR1.4)', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await open(draft);
    await userEvent.type(headline(), '!');
    resource.saveOwnChange.mockImplementationOnce(() =>
      answered({ outcome: 'conflict', changedAt: at }),
    );
    await click('save');
    expect(await screen.findByTestId('conflict')).toBeInTheDocument();
    const newer = makeOwnChangeRow(makeChangeRow({ revision: 7 }));
    resource.getOwnChange.mockImplementation(() => answered(page(newer)));
    await click('conflict-keep');
    await waitFor(() => expect(stateNow()).toHaveTextContent('Sparad'));
    expect(resource.saveOwnChange.mock.lastCall![0]).toMatchObject({
      revision: 7,
      content: { headline: 'Därför behövs byn!' },
    });
  });

  it('knows its own save again when the answer was lost', async () => {
    await open(draft);
    await userEvent.type(headline(), '!');
    resource.saveOwnChange.mockImplementationOnce(() => failed('network'));
    const mine = makeOwnChangeRow(
      makeChangeRow({ revision: 2, content: { headline: 'Därför behövs byn!' } }),
    );
    resource.getOwnChange.mockImplementation(() => answered(page(mine)));
    await click('save');
    await waitFor(() => expect(stateNow()).toHaveTextContent('Sparad'));
    expect(screen.queryByTestId('save-failed')).not.toBeInTheDocument();
  });

  it('keeps what was written to copy when the change can no longer be written in', async () => {
    await open(draft);
    await userEvent.type(headline(), '!');
    resource.saveOwnChange.mockImplementation(() => answered(page(waiting, 'state_changed')));
    await click('save');
    expect(await screen.findByTestId('state-changed')).toBeInTheDocument();
    expect(screen.getByTestId<HTMLTextAreaElement>('left-over').value).toMatch(
      /^Därför behövs byn!\n[^]*Jag räknade fel\.$/,
    );
  });

  it('can be saved as a new change when it was deleted in another window', async () => {
    await open(draft);
    await userEvent.type(headline(), '!');
    resource.saveOwnChange.mockImplementationOnce(() => answered(page(none, 'state_changed')));
    await click('save');
    expect(await screen.findByTestId('save-failed')).toHaveTextContent('finns inte längre');
    expect(headline()).toHaveValue('Därför behövs byn!');
    await click('save');
    await waitFor(() => expect(resource.saveOwnChange.mock.lastCall![0].revision).toBeNull());
  });

  it('saves the change before its first picture (FR1.3)', async () => {
    await open(none);
    prepareImage.mockResolvedValue({ ok: true, data: new Blob(['x']) });
    resource.addPicture.mockImplementation(() =>
      answered({ outcome: 'stored', address: 'https://example.org/bild.webp' }),
    );
    await userEvent.upload(
      screen.getByLabelText('Huvudbild'),
      new File(['x'], 'bild.jpg', { type: 'image/jpeg' }),
    );
    expect(await screen.findByTestId('saved-for-picture')).toBeInTheDocument();
    expect(resource.saveOwnChange).toHaveBeenCalledOnce();
    expect(resource.addPicture).toHaveBeenCalledWith('c-9', 't-1', expect.any(Blob));
    expect(await screen.findByTestId('edit-lead-image-alt')).toHaveValue('');
  });

  it('can be read, copied and deleted when the text is not published (FR4.4)', async () => {
    await open(closed);
    const box = await screen.findByTestId('kept-change');
    expect(box).toHaveTextContent('Ändringen som inte hann publiceras');
    expect(box).toHaveTextContent(/avpublicerades 9 januari 2027.*Utkastet nedan/);
    await click('read-change');
    expect(screen.getByTestId('text-to-read')).toHaveTextContent('Två bibliotek har stängt.');
    await click('delete-change');
    expect(screen.getByTestId('delete-change-dialog')).not.toHaveTextContent('publicerade texten');
    resource.deleteOwnChange.mockImplementation(() => answered({ outcome: 'deleted' }));
    await click('delete-confirm');
    const gone = await screen.findByTestId('change-deleted');
    expect(document.activeElement).toContainElement(gone);
  });

  it('says that there is nothing to change when the text is not published', async () => {
    await open(makeOwnChangeRow(null, { published: null, text: makeTextRow() }));
    expect(screen.getByTestId('not-public')).toHaveTextContent('Texten är inte publicerad');
  });

  it('previews the change, and can try again when it could not be fetched', async () => {
    resource.getOwnChange.mockImplementation(() => failed('network'));
    renderAsContributor(<ChangeTextPage id="t-1" />);
    await screen.findByTestId('load-error');
    resource.getOwnChange.mockImplementation(() => answered(page(draft)));
    await click('load-retry');
    await userEvent.click(await screen.findByTestId('preview'));
    expect(screen.getByText('Nils Prov')).toBeInTheDocument();
    expect(screen.getAllByText('Två bibliotek har stängt.').length).toBeGreaterThan(0);
  });

  it('says it all in English too', async () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    await open(draft);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Change a published text');
    expect(screen.getByTestId('change-state')).toHaveTextContent('Change not submitted');
    expect(screen.getByTestId('submit')).toHaveTextContent('Submit the change');
  });
});
