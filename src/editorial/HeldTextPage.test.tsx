import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEditorialArticle, makeRecord } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { TextRecords } from './contributorModel';

const resource = vi.hoisted(() => ({ getRecords: vi.fn(), getDeclinedText: vi.fn() }));
vi.mock('../resources/accessResource', () => resource);
const deleteArticle = vi.hoisted(() => vi.fn());
vi.mock('../resources/editorialResource', () => ({ deleteArticle }));
const { HeldTextPage } = await import('./HeldTextPage');

const held = (
  contributorState: TextRecords['contributorState'],
  overrides: Partial<TextRecords> = {},
): TextRecords => ({
  headline: 'Därför behövs byn',
  contributorName: 'Nils Prov',
  contributorState,
  hasAccess: contributorState !== 'left',
  records: [makeRecord(), makeRecord({ id: 2, kind: 'taken_down', by: 'Bo' })],
  revision: 3,
  oncePublic: true,
  canDelete: false,
  ...overrides,
});
const onLoad = vi.fn();
const Place = () => <p data-testid="place">{JSON.stringify(useLocation())}</p>;
const show = () =>
  renderAsEditor(
    <Routes>
      <Route path="/redaktion" element={<Place />} />
      <Route path="*" element={<HeldTextPage id="t-1" onLoad={onLoad} />} />
    </Routes>,
    { path: '/redaktion/artiklar/t-1' },
  );

describe('a text that its contributor has (after BR4.8)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    resource.getDeclinedText.mockImplementation(() => answered(null));
  });

  it.each([
    ['working', 'Nils Prov arbetar med texten.', true],
    ['returned', 'Texten är returnerad till Nils Prov.', true],
    ['declined', 'Texten är avböjd.', false],
  ] as const)('says who has it, and what was decided: %s', async (state, title, comesBack) => {
    resource.getRecords.mockImplementation(() => answered(held(state)));
    show();
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(title);
    expect(resource.getRecords).toHaveBeenCalledWith('t-1');
    expect(await screen.findByTestId('held-headline')).toHaveTextContent('Därför behövs byn');
    expect(Boolean(screen.queryByText(/läsa och publicera den igen/))).toBe(comesBack);
    const records = screen.getByRole('region', { name: 'Tidigare beslut' });
    expect(records).toHaveTextContent('Bo avpublicerade texten');
    // An editor who is not an administrator has nothing to delete with.
    expect(screen.queryByTestId('article-delete')).not.toBeInTheDocument();
  });

  it.each([
    [true, 'som den senast var publicerad'],
    [false, 'som den senast var godkänd'],
  ])(
    'says when it becomes the editors’, if its writer has no access: %s (leaving BR4.4)',
    async (oncePublic, words) => {
      resource.getRecords.mockImplementation(() =>
        answered(held('left', { oncePublic, editorsFrom: '2027-01-30' })),
      );
      show();
      expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
        'Nils Prov har inte längre tillgång.',
      );
      expect(screen.getByTestId('held-text')).toHaveTextContent(
        `Texten blir redaktionens 30 januari 2027, ${words}.`,
      );
    },
  );

  it('says when it is deleted, if it was never accepted (leaving BR3.2)', async () => {
    resource.getRecords.mockImplementation(() =>
      answered(held('left', { oncePublic: false, deletedOn: '2027-01-30' })),
    );
    show();
    const page = await screen.findByTestId('held-text');
    expect(page).toHaveTextContent('Texten har aldrig godkänts. Den raderas 30 januari 2027');
    expect(page).not.toHaveTextContent('blir redaktionens');
  });

  it('shows a declined text to read (leaving BR4.3)', async () => {
    resource.getRecords.mockImplementation(() => answered(held('declined')));
    resource.getDeclinedText.mockImplementation(() =>
      answered(makeEditorialArticle({}, { body: 'Så var det.' })),
    );
    show();
    expect(await screen.findByText('Så var det.')).toBeInTheDocument();
    expect(resource.getDeclinedText).toHaveBeenCalledWith('t-1');
  });

  it.each([
    ['working', true],
    ['returned', true],
    ['left', false],
    ['declined', true],
  ] as const)(
    'lets an administrator delete it for good: %s (leaving BR4.1)',
    async (state, hasWriter) => {
      resource.getRecords.mockImplementation(() => answered(held(state, { canDelete: true })));
      deleteArticle.mockImplementation(() => answered({ outcome: 'done', imagesLeft: false }));
      show();
      await userEvent.click(await screen.findByTestId('article-delete'));
      expect(
        screen.getByTestId('confirm-dialog').textContent.includes('försvinner också för Nils'),
      ).toBe(hasWriter);
      await userEvent.click(screen.getByTestId('confirm-ok'));
      expect(deleteArticle).toHaveBeenCalledExactlyOnceWith('t-1', 3, '', state);
      expect(await screen.findByTestId('place')).toHaveTextContent('"deleted":"done"');
    },
  );

  it('deletes nothing when somebody was first, and shows how it is now', async () => {
    resource.getRecords.mockImplementationOnce(() =>
      answered(held('working', { canDelete: true })),
    );
    resource.getRecords.mockImplementation(() =>
      answered(held('returned', { canDelete: true, revision: 4 })),
    );
    deleteArticle.mockImplementation(() =>
      answered({ outcome: 'state_changed', contributorState: 'returned' }),
    );
    show();
    await userEvent.click(await screen.findByTestId('article-delete'));
    await userEvent.click(screen.getByTestId('confirm-ok'));
    expect(await screen.findByText('Texten är returnerad till Nils Prov.')).toBeInTheDocument();
    expect(screen.getByTestId('delete-message')).toHaveTextContent('så inget raderades');
  });

  it.each(['unchanged', 'waiting', undefined] as const)(
    'offers the text when the editors have it again: %s',
    async (state) => {
      resource.getRecords.mockImplementation(() => answered(held(state)));
      show();
      await userEvent.click(await screen.findByTestId('held-load'));
      expect(onLoad).toHaveBeenCalledOnce();
      expect(screen.queryByTestId('held-text')).not.toBeInTheDocument();
    },
  );

  it('says when there is no such text, and offers another try when it cannot look', async () => {
    resource.getRecords.mockImplementationOnce(() => failed('network'));
    resource.getRecords.mockImplementation(() => answered(null));
    show();
    await userEvent.click(await screen.findByTestId('load-retry'));
    expect(await screen.findByTestId('article-not-found')).toHaveTextContent(
      'Artikeln finns inte.',
    );
  });
});
