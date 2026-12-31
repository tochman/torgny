import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeRecord } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { TextRecords } from './contributorModel';

const resource = vi.hoisted(() => ({ getRecords: vi.fn() }));
vi.mock('../resources/accessResource', () => resource);
const { HeldTextPage } = await import('./HeldTextPage');

const held = (contributorState: TextRecords['contributorState']): TextRecords => ({
  headline: 'Därför behövs byn',
  contributorName: 'Nils Prov',
  contributorState,
  records: [makeRecord(), makeRecord({ id: 2, kind: 'taken_down', by: 'Bo' })],
});
const onLoad = vi.fn();
const show = () => renderAsEditor(<HeldTextPage id="t-1" onLoad={onLoad} />);

describe('a text that its contributor has (after BR4.8)', () => {
  beforeEach(() => vi.resetAllMocks());

  it.each([
    ['working', 'Nils Prov arbetar med texten.', true],
    ['returned', 'Texten är returnerad till Nils Prov.', true],
    ['declined', 'Texten är avböjd.', false],
  ] as const)('says who has it, and what was decided: %s', async (state, title, comesBack) => {
    resource.getRecords.mockImplementation(() => answered(held(state)));
    show();
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(title);
    expect(resource.getRecords).toHaveBeenCalledWith('t-1');
    expect(screen.getByTestId('held-headline')).toHaveTextContent('Därför behövs byn');
    expect(Boolean(screen.queryByText(/läsa och publicera den igen/))).toBe(comesBack);
    const records = screen.getByRole('region', { name: 'Tidigare beslut' });
    expect(records).toHaveTextContent('Bo avpublicerade texten');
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
