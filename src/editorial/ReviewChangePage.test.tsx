import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import { makeChangeRow, makeWaitingChangeRow } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import { toReviewOutcome } from './changeModel';

const resource = vi.hoisted(() => ({
  getWaitingChange: vi.fn(),
  adjustChange: vi.fn(),
  returnChange: vi.fn(),
  publishChange: vi.fn(),
  decideOnText: vi.fn(),
  getRecords: vi.fn(),
}));
vi.mock('../resources/accessResource', () => resource);
const { ReviewChangePage } = await import('./ReviewChangePage');

const at = '2027-01-09T13:20:00Z';
const waits = (overrides = {}) => toReviewOutcome(makeWaitingChangeRow(overrides));
const gone = (kind: string, own = false) =>
  toReviewOutcome({
    outcome: 'state_changed',
    contributor_name: 'Nils Prov',
    record: { id: 2, kind, at, by: own ? 'Anna Ek' : 'Nils Prov', own, comment: null },
  });
const onDecided = vi.fn();
const click = (testId: string) => userEvent.click(screen.getByTestId(testId));
const publish = () => click('publish-change');
const place = () => screen.getByTestId('place');

function Place() {
  const { pathname, state } = useLocation();
  return <output data-testid="place">{pathname + JSON.stringify(state)}</output>;
}
async function open(answer = waits()) {
  resource.getWaitingChange.mockImplementation(() => answered(answer));
  renderAsEditor(
    <>
      <ReviewChangePage id="t-1" onDecided={onDecided} />
      <Place />
    </>,
    { path: '/redaktion/inkommet/t-1/andring' },
  );
  await waitFor(() => expect(screen.queryByTestId('editorial-loading')).not.toBeInTheDocument());
}

describe('deciding about a change to a published text (US-0211 FR3)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.localStorage.clear();
    resource.publishChange.mockImplementation(() => answered({ outcome: 'done' }));
    resource.returnChange.mockImplementation(() => answered({ outcome: 'done' }));
  });

  it('shows who, why, and what differs from what readers see (FR3.2)', async () => {
    await open();
    expect(screen.getByTestId('change-panel')).toHaveTextContent(
      /Från Nils Prov, inskickad 9 januari 2027.*Förklaring:Jag räknade fel\./,
    );
    expect(screen.getByText('Tre').tagName).toBe('DEL');
    expect(screen.getByText('Två').tagName).toBe('INS');
    expect(screen.getByTestId('open-on-site')).toHaveAttribute('href', '/articles/byn');
    expect(screen.getByTestId('open-in-tool')).toHaveAttribute('href', '/redaktion/artiklar/t-1');
    expect(screen.queryByTestId('published-changed')).not.toBeInTheDocument();
    expect(screen.queryByTestId('has-changes')).not.toBeInTheDocument();
  });

  it('asks whether readers need a correction, and publishes nothing without an answer (FR3.4)', async () => {
    await open();
    const question = screen.getByRole('radiogroup', { name: 'Behöver läsarna en rättelse?' });
    const [yes, no] = within(question).getAllByRole('radio');
    expect(yes).not.toBeChecked();
    expect(no).not.toBeChecked();
    await publish();
    expect(resource.publishChange).not.toHaveBeenCalled();
    expect(yes).toHaveFocus();
    expect(yes).toHaveAccessibleDescription('Välj om läsarna behöver en rättelse.');
    await userEvent.click(no!);
    expect(screen.queryByText('Välj om läsarna behöver en rättelse.')).not.toBeInTheDocument();
    await publish();
    expect(resource.publishChange).toHaveBeenCalledWith({
      id: 't-1',
      revision: 3,
      articleRevision: 7,
      correction: null,
      replace: false,
    });
    await waitFor(() =>
      expect(place()).toHaveTextContent(
        '/redaktion/inkommet{"decided":{"kind":"change_published","name":"Nils Prov"}}',
      ),
    );
    expect(onDecided).toHaveBeenCalledOnce();
  });

  it('needs both what was changed and why, and publishes them with the change (FR3.5)', async () => {
    await open();
    await click('correct-yes');
    await publish();
    const what = screen.getByLabelText('Vad som ändrades');
    expect(what).toHaveFocus();
    expect(what).toHaveAccessibleDescription('Skriv vad som ändrades.');
    await userEvent.type(what, ' Två, inte tre. ');
    await publish();
    expect(screen.getByLabelText('Varför')).toHaveFocus();
    await userEvent.type(screen.getByLabelText('Varför'), 'Fel räknat.');
    await publish();
    expect(resource.publishChange).toHaveBeenCalledOnce();
    expect(resource.publishChange.mock.calls[0]![0].correction).toEqual({
      whatChanged: 'Två, inte tre.',
      why: 'Fel räknat.',
    });
  });

  it('adjusts the change, and must save that before a decision (FR3.3)', async () => {
    await open();
    await click('adjust-toggle');
    await userEvent.type(screen.getByLabelText('Rubrik'), '!');
    await click('correct-no');
    await publish();
    expect(resource.publishChange).not.toHaveBeenCalled();
    expect(document.activeElement).toContainElement(screen.getByTestId('save-first'));
    const stored = makeChangeRow({
      state: 'waiting',
      revision: 4,
      content: { headline: 'Därför behövs byn!' },
    });
    resource.adjustChange.mockImplementation(() => answered(waits({ change: stored })));
    await click('save-first-save');
    expect(await screen.findByTestId('adjusted')).toHaveTextContent('Justeringen är sparad.');
    expect(resource.adjustChange).toHaveBeenCalledWith(
      't-1',
      3,
      expect.objectContaining({ headline: 'Därför behövs byn!' }),
    );
    await publish();
    expect(resource.publishChange.mock.calls[0]![0].revision).toBe(4);
  });

  it('can drop an adjustment, and keeps one that could not be saved', async () => {
    await open();
    await click('adjust-toggle');
    await userEvent.type(screen.getByLabelText('Rubrik'), '!');
    resource.adjustChange.mockImplementation(() => failed('network'));
    await click('adjust-save');
    expect(await screen.findByTestId('review-failed')).toHaveTextContent('sparades inte');
    expect(screen.getByLabelText('Rubrik')).toHaveValue('Därför behövs byn!');
    await click('return-change');
    await click('save-first-drop');
    expect(screen.getByLabelText('Rubrik')).toHaveValue('Därför behövs byn');
  });

  it('returns the change with a comment, which is required (FR3.6)', async () => {
    await open();
    await click('return-change');
    const dialog = screen.getByTestId('decision-dialog');
    expect(dialog).toHaveTextContent('Returnera ändringen till Nils Prov?');
    expect(dialog).toHaveTextContent('Den publicerade texten ligger kvar som den är.');
    await click('decision-send');
    expect(resource.returnChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('decision-comment')).toHaveFocus();
    await userEvent.type(screen.getByTestId('decision-comment'), 'Varifrån?');
    await click('decision-cancel');
    expect(screen.getByTestId('return-change')).toHaveFocus();
    await click('return-change');
    expect(screen.getByTestId('decision-comment')).toHaveValue('Varifrån?');
    await click('decision-send');
    expect(resource.returnChange).toHaveBeenCalledWith('t-1', 3, 'Varifrån?');
    await waitFor(() => expect(place()).toHaveTextContent('"kind":"change_returned"'));
  });

  it('says that the published text has been changed meanwhile (FR4.2)', async () => {
    const { published } = makeWaitingChangeRow();
    await open(
      waits({
        published: { ...published, changed_by_editors_at: '2027-01-09T14:10:00Z' },
        change: makeChangeRow({ state: 'waiting', published_changed: true }),
      }),
    );
    expect(screen.getByTestId('published-changed')).toHaveTextContent(
      /En redaktör ändrade den 9 januari 2027.*efter att Nils Prov började/,
    );
  });

  it('replaces what editors have not published only when that is chosen (FR4.3)', async () => {
    await open(waits({ has_changes: true }));
    await click('correct-no');
    await publish();
    expect(resource.publishChange).not.toHaveBeenCalled();
    expect(document.activeElement).toContainElement(screen.getByTestId('has-changes'));
    expect(screen.getByTestId('open-first')).toHaveAttribute('href', '/redaktion/artiklar/t-1');
    await click('publish-anyway');
    expect(resource.publishChange.mock.calls[0]![0].replace).toBe(true);
  });

  it('asks about them also when they came after the page was opened', async () => {
    resource.publishChange.mockImplementation(() => answered({ outcome: 'has_changes' }));
    await open();
    await click('correct-no');
    await publish();
    expect(await screen.findByTestId('has-changes')).toBeInTheDocument();
    expect(place()).toHaveTextContent('/andring');
  });

  it.each([
    ['taken_back', 'Nils Prov tog tillbaka ändringen 9 januari 2027'],
    ['returned', 'returnerade ändringen'],
    ['closed', 'Texten är avpublicerad, så ändringen kan inte publiceras. Nils Prov har den kvar.'],
  ])('does nothing when something else came first: %s (FR4.1, FR4.4)', async (kind, words) => {
    await open();
    await click('correct-yes');
    await userEvent.type(screen.getByLabelText('Vad som ändrades'), 'Två, inte tre.');
    await userEvent.type(screen.getByLabelText('Varför'), 'Fel räknat.');
    resource.publishChange.mockImplementation(() => answered(gone(kind)));
    await publish();
    const refused = await screen.findByTestId('change-refused');
    expect(refused).toHaveTextContent('Ditt beslut gäller inte');
    expect(refused).toHaveTextContent(words);
    expect(document.activeElement).toContainElement(screen.getByRole('heading', { level: 1 }));
    // What was written is not lost.
    expect(screen.getByTestId('left-over')).toHaveValue('Två, inte tre.\n\nFel räknat.');
  });

  it('says that it does not wait when the page is opened too late, or never did', async () => {
    await open(gone('published'));
    expect(screen.getByTestId('change-refused')).toHaveTextContent('Ändringen väntar inte längre');
  });

  it('knows that it was published when the answer was lost', async () => {
    await open();
    await click('correct-no');
    resource.publishChange.mockImplementation(() => failed('network'));
    await publish();
    expect(await screen.findByTestId('review-failed')).toHaveTextContent('är inte publicerad');
    resource.getWaitingChange.mockImplementation(() => failed('network'));
    await publish();
    await waitFor(() =>
      expect(screen.getByTestId('review-failed')).toHaveTextContent('Vi fick inget svar'),
    );
    resource.getWaitingChange.mockImplementation(() => answered(gone('published', true)));
    await publish();
    await waitFor(() => expect(place()).toHaveTextContent('change_published'));
  });

  it('keeps the correction while a newer version is loaded, and shows the history', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await open();
    await click('correct-yes');
    await userEvent.type(screen.getByLabelText('Vad som ändrades'), 'Två.');
    await userEvent.type(screen.getByLabelText('Varför'), 'Fel.');
    resource.publishChange.mockImplementation(() =>
      answered({ outcome: 'conflict', changedAt: at }),
    );
    await publish();
    await userEvent.click(await screen.findByTestId('conflict-load'));
    expect(await screen.findByLabelText('Vad som ändrades')).toHaveValue('Två.');
    await click('change-records-toggle');
    expect(screen.getByTestId('record')).toHaveTextContent('Nils Prov skickade in en ändring');
  });

  it('shows what stops the publication, and opens the field that it is about', async () => {
    await open();
    await click('correct-no');
    resource.publishChange.mockImplementation(() =>
      answered({ outcome: 'problems', problems: [{ field: 'headline', reason: 'missing' }] }),
    );
    await publish();
    expect(await screen.findByTestId('problem-list')).toBeInTheDocument();
    expect(screen.getByLabelText('Rubrik')).toBeVisible();
  });

  it('says it in English too', async () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    await open();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Change to a published text',
    );
    expect(screen.getByRole('radiogroup', { name: 'Do readers need a correction?' })).toBeVisible();
  });
});
