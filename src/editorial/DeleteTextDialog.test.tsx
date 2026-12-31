import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeOwnText } from '../test/editorialFactories';
import { answered, failed, renderAsContributor } from '../test/editorialRender';

const resource = vi.hoisted(() => ({ deleteOwnText: vi.fn(), getOwnText: vi.fn() }));
vi.mock('../resources/contributorResource', () => resource);
const { DeleteTextDialog } = await import('./DeleteTextDialog');

const own = makeOwnText({ revision: 3 });
const on = { onDeleted: vi.fn(), onChanged: vi.fn(), onLoad: vi.fn(), onClose: vi.fn() };
const show = (text = own) => renderAsContributor(<DeleteTextDialog own={text} {...on} />);
const press = (testId: string) => userEvent.click(screen.getByTestId(testId));

describe('deleting a text of one’s own (US2.5)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('names the text, says what disappears, and does nothing when the answer is no', async () => {
    show();
    const dialog = screen.getByRole('dialog', { name: 'Radera "Därför behövs byn"?' });
    expect(dialog).toHaveTextContent('Det går inte att ångra.');
    expect(screen.getByTestId('delete-confirm')).not.toHaveFocus();
    await press('delete-cancel');
    expect(on.onClose).toHaveBeenCalledOnce();
    expect(resource.deleteOwnText).not.toHaveBeenCalled();
  });

  it('has words for a text without a headline', () => {
    show({ ...own, content: { ...own.content, headline: '' } });
    expect(screen.getByRole('dialog', { name: 'Radera "Utan rubrik"?' })).toBeInTheDocument();
  });

  it.each(['deleted', 'not_found'])('is done when the answer is: %s', async (outcome) => {
    resource.deleteOwnText.mockImplementation(() => answered({ outcome }));
    show();
    await press('delete-confirm');
    expect(resource.deleteOwnText).toHaveBeenCalledExactlyOnceWith('c-9', 't-1', 3);
    expect(on.onDeleted).toHaveBeenCalledOnce();
  });

  it('deletes once, and cannot be closed before the answer', async () => {
    resource.deleteOwnText.mockImplementation(() => new Promise(() => {}));
    show();
    await userEvent.dblClick(screen.getByTestId('delete-confirm'));
    expect(resource.deleteOwnText).toHaveBeenCalledOnce();
    expect(screen.getByTestId('delete-confirm')).toHaveTextContent('Raderar…');
    await press('delete-cancel');
    await userEvent.keyboard('{Escape}');
    expect(on.onClose).not.toHaveBeenCalled();
  });

  it('leads to the newer version when the text was changed somewhere else', async () => {
    resource.deleteOwnText.mockImplementation(() =>
      answered({ outcome: 'conflict', changedAt: '2026-12-30T10:00:00Z' }),
    );
    show();
    await press('delete-confirm');
    expect(await screen.findByTestId('delete-failed')).toHaveTextContent('är inte raderad');
    expect(screen.queryByTestId('delete-confirm')).not.toBeInTheDocument();
    await press('delete-load');
    expect(on.onLoad).toHaveBeenCalledOnce();
  });

  it('hands over what the text is now, when it cannot be deleted', async () => {
    const text = makeOwnText({ state: 'waiting' });
    resource.deleteOwnText.mockImplementationOnce(() =>
      answered({ outcome: 'state_changed', text }),
    );
    resource.deleteOwnText.mockImplementationOnce(() => answered({ outcome: 'once_public' }));
    show();
    await press('delete-confirm');
    expect(on.onChanged).toHaveBeenLastCalledWith(text);
    await press('delete-confirm');
    expect(on.onChanged).toHaveBeenLastCalledWith({ ...own, oncePublic: true });
    expect(on.onDeleted).not.toHaveBeenCalled();
  });

  describe('when no answer came (pictures BR6.4)', () => {
    beforeEach(() => resource.deleteOwnText.mockImplementation(() => failed('network')));

    it('is done if the text is gone', async () => {
      resource.getOwnText.mockImplementation(() => answered(null));
      show();
      await press('delete-confirm');
      await waitFor(() => expect(on.onDeleted).toHaveBeenCalledOnce());
    });

    it.each([
      ['the text is still there', () => answered(own), 'Texten är inte raderad.'],
      ['nobody knows', () => failed('network'), 'vi vet inte om texten är raderad'],
    ])('says how it stands, and can be tried again: %s', async (_, look, words) => {
      resource.getOwnText.mockImplementation(look);
      show();
      await press('delete-confirm');
      expect(await screen.findByRole('alert')).toHaveTextContent(words);
      await press('delete-confirm');
      expect(resource.deleteOwnText).toHaveBeenCalledTimes(2);
      expect(on.onDeleted).not.toHaveBeenCalled();
    });
  });

  it('says that nothing is deleted when it is refused', async () => {
    resource.deleteOwnText.mockImplementation(() => failed('unknown'));
    show();
    await press('delete-confirm');
    expect(await screen.findByTestId('delete-failed')).toHaveTextContent('Texten är inte raderad.');
    expect(resource.getOwnText).not.toHaveBeenCalled();
  });
});
