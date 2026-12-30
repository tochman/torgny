import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { Waiting } from './contributorModel';
import { useLoaded } from './useLoaded';

const resource = vi.hoisted(() => ({ listWaiting: vi.fn() }));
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
};

describe('what waits for a decision (US4.1)', () => {
  beforeEach(() => vi.resetAllMocks());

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
});
