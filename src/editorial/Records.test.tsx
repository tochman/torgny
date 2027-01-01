import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeRecord } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';

const resource = vi.hoisted(() => ({ getRecords: vi.fn() }));
vi.mock('../resources/accessResource', () => resource);
const { Records, RecordsDialog } = await import('./Records');

const at = '2026-12-30T10:00:00Z';
const later = '2027-01-02T07:00:00Z';
const show = () => renderAsEditor(<RecordsDialog id="t-1" headline="Byn" onClose={vi.fn()} />);

describe('what was decided about a text (decisions BR3.1)', () => {
  beforeEach(() => vi.resetAllMocks());

  it.each([
    [{ kind: 'submitted' }, 'Nils Prov skickade in texten 30 december 2026 kl. 11:00.'],
    [{ kind: 'taken_back' }, 'Nils Prov tog tillbaka texten'],
    [{ kind: 'returned', by: 'Bo' }, 'Bo returnerade texten'],
    [{ kind: 'declined', by: 'Bo' }, 'Bo avböjde texten'],
    [{ kind: 'accepted', by: 'Bo', publishAt: at }, 'Bo publicerade texten'],
    [
      { kind: 'accepted', by: 'Bo', publishAt: later },
      'Bo schemalade texten 30 december 2026 kl. 11:00. Den publiceras 2 januari 2027 kl. 08:00.',
    ],
    [{ kind: 'time_changed', by: 'Bo', publishAt: later }, 'Bo ändrade tiden'],
    [{ kind: 'time_changed', by: 'Bo', publishAt: at }, 'Bo publicerade texten'],
    [{ kind: 'returned', by: undefined }, 'Någon returnerade texten'],
    [{ kind: 'taken_down', by: 'Bo' }, 'Bo avpublicerade texten 30 december 2026 kl. 11:00.'],
    [
      { kind: 'access_removed', by: 'Bo' },
      'Bo tog bort skribentens tillgång 30 december 2026 kl. 11:00. Texten väntar inte längre.',
    ],
    // The night has no name (leaving BR3.6).
    [
      { kind: 'access_removed', by: undefined },
      'Tillgången togs bort 30 december 2026 kl. 11:00, eftersom inbjudan inte användes.',
    ],
    // The time that was removed had passed, which does not make it a publication.
    [{ kind: 'time_cancelled', by: 'Bo', publishAt: at }, 'Bo tog bort tiden 30 december 2026'],
  ] as const)('says who, what and when: %j', (record, words) => {
    renderAsEditor(<Records records={[makeRecord({ at, ...record })]} />);
    expect(screen.getByTestId('record')).toHaveTextContent(words);
  });

  it('has what was decided about changes in the same list, by time (US-0211)', async () => {
    const change = { id: 1, by: 'Anna Ek', own: false };
    resource.getRecords.mockImplementation(() =>
      answered({
        records: [makeRecord({ at }), makeRecord({ id: 2, at: later, kind: 'taken_down' })],
        changes: [
          { ...change, kind: 'submitted', by: 'Nils Prov', at: '2026-12-31T10:00:00Z' },
          { ...change, id: 2, kind: 'returned', at: '2027-01-01T10:00:00Z', comment: 'Källa?' },
        ],
      }),
    );
    show();
    const shown = (await screen.findAllByTestId('record')).map((row) => row.textContent);
    expect(shown).toEqual([
      expect.stringContaining('skickade in texten'),
      'Nils Prov skickade in en ändring 31 december 2026 kl. 11:00.',
      'Anna Ek returnerade ändringen 1 januari 2027 kl. 11:00.Källa?',
      expect.stringContaining('avpublicerade texten'),
    ]);
  });

  it.each([
    ['taken_back', 'Anna Ek tog tillbaka ändringen'],
    ['published', 'Anna Ek publicerade ändringen'],
    [
      'closed',
      'Anna Ek avpublicerade texten 30 december 2026 kl. 11:00, medan en ändring väntade.',
    ],
    ['access_removed', 'Ändringen togs tillbaka 30 december 2026 kl. 11:00, när skribentens'],
  ] as const)('says what happened to a change: %s (US-0211)', (kind, words) => {
    renderAsEditor(<Records changes={[{ id: 1, kind, at, by: 'Anna Ek', own: true }]} />);
    expect(screen.getByTestId('record')).toHaveTextContent(words);
  });

  it('shows a comment as it was written, never as code', async () => {
    const comment = 'Rad ett\n<b>två</b>';
    resource.getRecords.mockImplementation(() =>
      answered({ records: [makeRecord(), makeRecord({ id: 2, kind: 'returned', comment })] }),
    );
    show();
    expect((await screen.findByTestId('record-comment')).textContent).toBe(comment);
    expect(screen.getByRole('dialog', { name: 'Besluten om ”Byn”' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Besluten om/ })).toHaveFocus();
  });

  it('offers another try when they cannot be loaded', async () => {
    resource.getRecords.mockImplementationOnce(() => failed('network'));
    resource.getRecords.mockImplementation(() => answered({ records: [makeRecord()] }));
    show();
    await userEvent.click(await screen.findByTestId('load-retry'));
    expect(await screen.findByTestId('record')).toBeInTheDocument();
  });

  it('says when there are none', async () => {
    resource.getRecords.mockImplementation(() => answered(null));
    show();
    expect(await screen.findByText('Inga beslut finns om texten.')).toBeInTheDocument();
  });
});
