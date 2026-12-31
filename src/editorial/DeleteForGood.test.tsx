import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { DeleteForGoodProps } from './DeleteForGood';

const resource = vi.hoisted(() => ({ deleteArticle: vi.fn() }));
vi.mock('../resources/editorialResource', () => resource);
const { DeleteForGood } = await import('./DeleteForGood');

const onDeleted = vi.fn();
const onConflict = vi.fn();
const onWorking = vi.fn();
const show = (article: Partial<DeleteForGoodProps['article']> = {}) =>
  renderAsEditor(
    <DeleteForGood
      article={{ id: 't-1', revision: 4, headline: 'Byn', contributorState: 'working', ...article }}
      onDeleted={onDeleted}
      onConflict={onConflict}
      onWorking={onWorking}
    />,
  );
const press = (testId: string) => userEvent.click(screen.getByTestId(testId));

describe('deleting for good (leaving BR4.1, BR4.2)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('asks first, and sends the version, the reason and who had the text', async () => {
    resource.deleteArticle.mockImplementation(() =>
      answered({ outcome: 'done', imagesLeft: true }),
    );
    show({ writer: 'Nils Prov' });
    await press('article-delete');
    const dialog = screen.getByTestId('confirm-dialog');
    expect(dialog).toHaveTextContent('”Byn” raderas för alltid');
    expect(dialog).toHaveTextContent('Texten försvinner också för Nils Prov');
    await userEvent.type(screen.getByLabelText('Anledning (frivillig)'), ' Begäran ');
    expect(resource.deleteArticle).not.toHaveBeenCalled();
    await press('confirm-ok');
    expect(resource.deleteArticle).toHaveBeenCalledExactlyOnceWith('t-1', 4, 'Begäran', 'working');
    await waitFor(() => expect(onDeleted).toHaveBeenCalledExactlyOnceWith(true));
    expect(onWorking.mock.calls).toEqual([[true], [false]]);
  });

  it('does not say that a person without access loses the text', async () => {
    show();
    await press('article-delete');
    expect(screen.getByTestId('confirm-dialog')).not.toHaveTextContent('försvinner också');
    await userEvent.click(screen.getByRole('button', { name: 'Avbryt' }));
    expect(resource.deleteArticle).not.toHaveBeenCalled();
  });

  it.each([
    { outcome: 'conflict', changedAt: '2026-12-31T08:00:00Z' },
    { outcome: 'state_changed', contributorState: 'waiting' },
  ])('says that nothing was deleted when somebody was first: $outcome', async (answer) => {
    resource.deleteArticle.mockImplementation(() => answered(answer));
    show();
    await press('article-delete');
    await press('confirm-ok');
    expect(await screen.findByTestId('delete-message')).toHaveTextContent('så inget raderades');
    expect(onConflict).toHaveBeenCalledExactlyOnceWith(answer);
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it.each([
    [() => answered({ outcome: 'not_allowed' }), 'Bara en administratör kan radera'],
    [() => failed('network'), 'Det gick inte'],
  ])('says when it was refused, and when there was no answer', async (answer, words) => {
    resource.deleteArticle.mockImplementation(answer);
    show();
    await press('article-delete');
    await press('confirm-ok');
    expect(await screen.findByTestId('delete-message')).toHaveTextContent(words);
    expect(onDeleted).not.toHaveBeenCalled();
    expect(onConflict).not.toHaveBeenCalled();
  });
});
