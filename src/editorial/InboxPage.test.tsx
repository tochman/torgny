import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import { makeRecord } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { PastSubmission, Waiting } from './contributorModel';
import { useLoaded } from './useLoaded';

const resource = vi.hoisted(() => ({
  listWaiting: vi.fn(),
  listPastSubmissions: vi.fn(),
  getRecords: vi.fn(),
}));
vi.mock('../resources/accessResource', () => resource);
const { InboxPage } = await import('./InboxPage');

/** As the editors' pages use it: they load what waits, for the menu too. */
function Inbox() {
  return <InboxPage waiting={useLoaded<Waiting>(resource.listWaiting)} />;
}
const first = {
  id: 't-1',
  contributorName: 'Nils Prov',
  headline: 'Den första',
  language: 'sv',
  submittedAt: '2026-12-29T09:12:00+00:00',
  submittedBefore: false,
  profileMissing: false,
};
const past: PastSubmission = {
  id: 't-9',
  recordId: 9,
  contributorName: 'Ada Prov',
  headline: 'Den gamla',
  kind: 'returned',
  at: '2026-12-28T09:12:00+00:00',
};

describe('what waits for a decision (US4.1)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    resource.listPastSubmissions.mockImplementation(() => answered({ texts: [], more: false }));
  });

  it('lists the texts in the order of the answer, with who wrote them', async () => {
    resource.listWaiting.mockImplementation(() =>
      answered({
        count: 2,
        texts: [first, { ...first, id: 't-2', headline: 'The second', language: 'en' }],
      }),
    );
    renderAsEditor(<Inbox />);
    const rows = await screen.findAllByTestId('inbox-row');
    expect(rows.map((row) => row.querySelector('a')?.textContent)).toEqual([
      'Den första',
      'The second',
    ]);
    expect(rows[0]).toHaveTextContent(/Nils Prov · Svenska · Inskickad /);
    expect(screen.getByRole('link', { name: 'The second' })).toHaveAttribute(
      'href',
      '/redaktion/inkommet/t-2',
    );
    expect(screen.getByTestId('inbox-count')).toHaveTextContent(
      '2 texter väntar på beslut, den äldsta först',
    );
  });

  it('has changes to published texts in the same list, the oldest first (US-0211 FR3.1)', async () => {
    const later = '2026-12-30T09:12:00+00:00';
    resource.listWaiting.mockImplementation(() =>
      answered({
        count: 3,
        texts: [first, { ...first, id: 't-3', submittedAt: '2026-12-31T09:12:00+00:00' }],
        changes: [{ ...first, id: 't-2', headline: 'En ändring', submittedAt: later }],
      }),
    );
    renderAsEditor(<Inbox />);
    const rows = await screen.findAllByTestId('inbox-row');
    expect(rows.map((row) => row.querySelector('a')?.getAttribute('href'))).toEqual([
      '/redaktion/inkommet/t-1',
      '/redaktion/inkommet/t-2/andring',
      '/redaktion/inkommet/t-3',
    ]);
    expect(screen.getAllByTestId('inbox-change')).toHaveLength(1);
    expect(rows[1]).toHaveTextContent('Ändring av publicerad text');
  });

  it.each([
    ['change_published', 'Ändringen är publicerad.'],
    ['change_returned', 'Ändringen är returnerad till Nils Prov.'],
  ])('says what was decided about a change: %s (US-0211)', async (kind, words) => {
    resource.listWaiting.mockImplementation(() => answered({ count: 0, texts: [], changes: [] }));
    renderAsEditor(<Inbox />, {
      path: {
        pathname: '/redaktion/inkommet',
        state: { decided: { kind, name: 'Nils Prov' } },
      },
    });
    expect(screen.getByTestId('inbox-decided')).toHaveTextContent(words);
    expect(await screen.findByTestId('inbox-empty')).toBeInTheDocument();
  });

  it('counts one in the singular', async () => {
    resource.listWaiting.mockImplementation(() => answered({ count: 1, texts: [first] }));
    renderAsEditor(<Inbox />);
    expect(await screen.findByTestId('inbox-count')).toHaveTextContent('1 text väntar på beslut');
  });

  it('says so when nothing waits', async () => {
    resource.listWaiting.mockImplementation(() => answered({ count: 0, texts: [] }));
    renderAsEditor(<Inbox />);
    expect(await screen.findByTestId('inbox-empty')).toHaveTextContent('Inget väntar på beslut.');
    expect(screen.queryByTestId('inbox-count')).not.toBeInTheDocument();
  });

  it('offers another try when it cannot be loaded', async () => {
    resource.listWaiting.mockImplementationOnce(() => failed('network'));
    resource.listWaiting.mockImplementation(() => answered({ count: 1, texts: [first] }));
    renderAsEditor(<Inbox />);
    await userEvent.click(await screen.findByRole('button', { name: 'Försök igen' }));
    expect(await screen.findByTestId('inbox-row')).toBeInTheDocument();
  });

  it('marks what has been submitted before, and what lacks a profile (decisions BR1.6)', async () => {
    resource.listWaiting.mockImplementation(() =>
      answered({
        count: 2,
        texts: [
          { ...first, submittedBefore: true, profileMissing: true },
          { ...first, id: 't-2' },
        ],
      }),
    );
    renderAsEditor(<Inbox />);
    const rows = await screen.findAllByTestId('inbox-row');
    expect(rows[0]).toHaveTextContent('Inskickad igen');
    expect(rows[0]).toHaveTextContent('Profil saknas');
    expect(rows[1]).not.toHaveTextContent(/Inskickad igen|Profil saknas/);
  });

  it.each([
    ['return', 'Texten är returnerad till Nils Prov.'],
    ['decline', 'Texten är avböjd.'],
  ])('says what was just decided, and reads it aloud: %s (NFR5.5)', async (kind, words) => {
    resource.listWaiting.mockImplementation(() => answered({ count: 0, texts: [] }));
    renderAsEditor(<Inbox />, {
      path: { pathname: '/redaktion/inkommet', state: { decided: { kind, name: 'Nils Prov' } } },
    });
    const message = await screen.findByTestId('inbox-decided');
    expect(message).toHaveTextContent(words);
    expect(message.parentElement).toHaveFocus();
  });

  it('shows the first list before the second one is asked for (decisions NFR7.32)', async () => {
    resource.listWaiting.mockImplementation(() => new Promise(() => {}));
    renderAsEditor(<Inbox />);
    expect(resource.listPastSubmissions).not.toHaveBeenCalled();
  });

  it('lists what has left it, with what was decided but never the text (decisions BR3.3)', async () => {
    resource.listWaiting.mockImplementation(() => answered({ count: 1, texts: [first] }));
    resource.listPastSubmissions.mockImplementation(() =>
      answered({
        texts: [past, { ...past, id: 't-8', recordId: 8, kind: 'taken_back', headline: 'Åter' }],
        more: false,
      }),
    );
    resource.getRecords.mockImplementation(() =>
      answered({
        records: [
          makeRecord(),
          makeRecord({ id: 9, kind: 'returned', by: 'Bo', comment: 'Kort.' }),
        ],
      }),
    );
    renderAsEditor(<Inbox />);
    const rows = await screen.findAllByTestId('past-row');
    expect(screen.getByRole('heading', { name: 'Inte längre här' })).toBeInTheDocument();
    expect(rows[0]).toHaveTextContent(/Den gamla.*Ada Prov · Returnerad 28 december/);
    expect(rows[1]).toHaveTextContent('Tillbakatagen');
    expect(rows[0]?.querySelector('a')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Visa besluten: Den gamla' }));
    expect(resource.getRecords).toHaveBeenCalledWith('t-9');
    expect(await screen.findByText('Kort.')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Visa besluten: Den gamla' })).toHaveFocus();
  });

  it.each([
    [
      'sv',
      'Torgnys brevlåda får ett mejl när en text skickas in, men högst tre per dygn om samma skribents texter. Alla texter som väntar finns här.',
    ],
    [
      'en',
      "Torgny's mailbox gets an e-mail when a text is submitted, but at most three in 24 hours about the same contributor's texts. All texts that are waiting are here.",
    ],
  ])('says how many e-mails are sent, also when nothing waits: %s', async (language, words) => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    resource.listWaiting.mockImplementation(() => answered({ count: 0, texts: [] }));
    renderAsEditor(<Inbox />);
    window.localStorage.clear();
    await screen.findByTestId('inbox-empty');
    expect(screen.getByTestId('inbox-mail-limit').textContent).toBe(words);
  });

  it('is without the second list when nothing has left the first', async () => {
    resource.listWaiting.mockImplementation(() => answered({ count: 0, texts: [] }));
    renderAsEditor(<Inbox />);
    await screen.findByTestId('inbox-empty');
    await waitFor(() => expect(screen.queryByText('Inte längre här')).not.toBeInTheDocument());
  });

  it('shows more after the last one, and keeps the rest when that fails', async () => {
    resource.listWaiting.mockImplementation(() => answered({ count: 0, texts: [] }));
    resource.listPastSubmissions
      .mockImplementationOnce(() => answered({ texts: [past], more: true }))
      .mockImplementationOnce(() => failed('network'))
      .mockImplementationOnce(() =>
        answered({ texts: [{ ...past, id: 't-8', recordId: 8 }], more: false }),
      );
    renderAsEditor(<Inbox />);
    await userEvent.click(await screen.findByTestId('past-more'));
    expect(await screen.findByTestId('past-more-failed')).toBeInTheDocument();
    expect(screen.getAllByTestId('past-row')).toHaveLength(1);
    await userEvent.click(screen.getByTestId('past-more'));
    await waitFor(() => expect(screen.getAllByTestId('past-row')).toHaveLength(2));
    expect(resource.listPastSubmissions).toHaveBeenLastCalledWith(past);
    expect(screen.queryByTestId('past-more')).not.toBeInTheDocument();
  });

  it('still shows what waits when the second list fails', async () => {
    resource.listWaiting.mockImplementation(() => answered({ count: 1, texts: [first] }));
    resource.listPastSubmissions.mockImplementation(() => failed('network'));
    renderAsEditor(<Inbox />);
    expect(await screen.findByTestId('load-error')).toHaveTextContent('Listan kunde inte hämtas.');
    expect(screen.getByTestId('inbox-row')).toBeInTheDocument();
  });
});
