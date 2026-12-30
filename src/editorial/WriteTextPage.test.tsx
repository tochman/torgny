import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeOwnText } from '../test/editorialFactories';
import { answered, failed, renderAsContributor } from '../test/editorialRender';
import type { TextContent } from './contributorModel';

const resource = vi.hoisted(() => ({
  getOwnText: vi.fn(),
  saveOwnText: vi.fn(),
  submitOwnText: vi.fn(),
}));
vi.mock('../resources/contributorResource', () => resource);
const { WriteTextPage } = await import('./WriteTextPage');

const stored = makeOwnText();
const waiting = makeOwnText({ state: 'waiting', revision: 2 });
const state = () => screen.getByTestId('save-state');
const headline = () => screen.getByLabelText('Rubrik');
const save = () => userEvent.click(screen.getByTestId('save'));
const submit = () => userEvent.click(screen.getByTestId('submit'));

const openNew = () =>
  renderAsContributor(<WriteTextPage id="t-1" isNew />, { path: '/redaktion/texter/ny' });
async function openStored() {
  renderAsContributor(<WriteTextPage id="t-1" isNew={false} />, {
    path: '/redaktion/texter/t-1',
  });
  await screen.findByLabelText('Rubrik');
}

describe('writing a text (US2.1, US3.1)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    resource.getOwnText.mockImplementation(() => answered(stored));
    resource.saveOwnText.mockImplementation(
      ({ revision, content }: { revision: number | null; content: TextContent }) =>
        answered({
          outcome: 'saved',
          text: makeOwnText({ revision: (revision ?? 0) + 1, content }),
        }),
    );
    resource.submitOwnText.mockImplementation(() =>
      answered({ outcome: 'submitted', text: waiting }),
    );
  });

  it('starts empty, with no language chosen, and saves whose it is (BR4.10, NFR1.14)', async () => {
    openNew();
    expect(state()).toHaveTextContent('Inte sparad än');
    expect(screen.getByLabelText('Språk')).toHaveValue('');
    expect(resource.getOwnText).not.toHaveBeenCalled();
    await userEvent.type(headline(), 'Ny');
    expect(state()).toHaveTextContent('Ej sparade ändringar');
    await save();
    expect(state()).toHaveTextContent('Sparad');
    expect(resource.saveOwnText).toHaveBeenCalledWith({
      contributorId: 'c-9',
      id: 't-1',
      revision: null,
      content: expect.objectContaining({ headline: 'Ny', language: '' }),
    });
  });

  it('suggests only what a contributor may choose, and has no picture button (BR4.4)', async () => {
    await openStored();
    const options = [...screen.getByLabelText<HTMLSelectElement>('Föreslå format').options].map(
      ({ value }) => value,
    );
    expect(options).toEqual(['', 'analysis', 'column', 'explainer', 'interview']);
    expect(screen.queryByTestId('tool-image')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Text')).toHaveAccessibleDescription(
      'En tom rad mellan styckena.',
    );
  });

  it('keeps what is written while it is saving, and saves with Ctrl+S', async () => {
    let answer = (_: unknown) => {};
    resource.saveOwnText.mockImplementation(() => new Promise((resolve) => (answer = resolve)));
    await openStored();
    await userEvent.type(headline(), ' nu');
    await userEvent.keyboard('{Control>}s{/Control}');
    expect(state()).toHaveTextContent('Sparar');
    await userEvent.type(headline(), ' också');
    const sent = resource.saveOwnText.mock.calls[0]?.[0].content;
    answer({
      ok: true,
      data: { outcome: 'saved', text: makeOwnText({ revision: 2, content: sent }) },
    });
    await waitFor(() => expect(state()).toHaveTextContent('Ej sparade ändringar'));
    expect(headline()).toHaveValue('Därför behövs byn nu också');
  });

  it('submits what is on the page, saved first, and then shows it to read (US3.1)', async () => {
    await openStored();
    await userEvent.type(headline(), '!');
    await submit();
    expect(await screen.findByRole('status')).toHaveTextContent('Texten är inskickad.');
    expect(resource.saveOwnText).toHaveBeenCalledOnce();
    expect(resource.submitOwnText).toHaveBeenCalledWith('c-9', 't-1', 2);
    expect(screen.getByTestId('text-state')).toHaveTextContent('Väntar');
    expect(screen.queryByLabelText('Rubrik')).not.toBeInTheDocument();
    expect(screen.getByTestId('text-to-read')).toHaveAttribute('lang', 'sv');
    expect(screen.getByText('viktigt').tagName).toBe('STRONG');
  });

  it('does not save again when nothing has changed', async () => {
    await openStored();
    await submit();
    expect(await screen.findByTestId('text-submitted')).toBeInTheDocument();
    expect(resource.saveOwnText).not.toHaveBeenCalled();
  });

  it('saves an empty new text first, and leads to what is missing (NFR7.12, AC3.1.2)', async () => {
    resource.submitOwnText.mockImplementation(() =>
      answered({
        outcome: 'problems',
        problems: [
          { field: 'headline', reason: 'write' },
          { field: 'language', reason: 'write' },
        ],
      }),
    );
    openNew();
    await submit();
    expect(await screen.findByTestId('not-submitted')).toHaveTextContent(
      'Texten är sparad som utkast, men inte inskickad.',
    );
    expect(resource.saveOwnText).toHaveBeenCalledOnce();
    expect(document.activeElement).toContainElement(screen.getByTestId('not-submitted'));
    expect(headline()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Språk')).toHaveAttribute('aria-invalid', 'true');
    // What is corrected is no longer pointed out.
    await userEvent.type(headline(), 'Nu');
    expect(headline()).not.toHaveAttribute('aria-invalid', 'true');
  });

  describe('when it was changed somewhere else (AC2.1.5)', () => {
    const newer = makeOwnText({
      revision: 7,
      content: { ...stored.content, headline: 'Från telefonen' },
    });
    beforeEach(async () => {
      resource.saveOwnText.mockImplementationOnce(() =>
        answered({ outcome: 'conflict', changedAt: '2026-12-30T10:00:00+00:00' }),
      );
      await openStored();
      await userEvent.type(headline(), '!');
      await save();
      expect(await screen.findByTestId('conflict')).toHaveTextContent(
        'Texten har ändrats någon annanstans',
      );
      expect(headline()).toHaveValue('Därför behövs byn!');
      resource.getOwnText.mockImplementation(() => answered(newer));
    });

    it('can load the newer version', async () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
      await userEvent.click(screen.getByTestId('conflict-load'));
      expect(await screen.findByLabelText('Rubrik')).toHaveValue('Från telefonen');
      expect(screen.queryByTestId('conflict')).not.toBeInTheDocument();
      confirm.mockRestore();
    });

    it('can keep what is on the page, but only after a question', async () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
      await userEvent.click(screen.getByTestId('conflict-keep'));
      expect(resource.saveOwnText).toHaveBeenCalledOnce();
      confirm.mockReturnValue(true);
      await userEvent.click(screen.getByTestId('conflict-keep'));
      await waitFor(() => expect(state()).toHaveTextContent('Sparad'));
      expect(resource.saveOwnText.mock.lastCall?.[0]).toMatchObject({
        revision: 7,
        content: { headline: 'Därför behövs byn!' },
      });
      confirm.mockRestore();
    });
  });

  it('looks after a lost answer: the text may be saved all the same (BR4.8)', async () => {
    resource.saveOwnText.mockImplementation(() => failed('network'));
    await openStored();
    await userEvent.type(headline(), '!');
    await save();
    // Announced to screen readers too (NFR5.2).
    expect(await screen.findByRole('alert')).toHaveTextContent('Vi fick inget svar.');
    expect(headline()).toHaveValue('Därför behövs byn!');

    const content = { ...stored.content, headline: 'Därför behövs byn!' };
    resource.getOwnText.mockImplementation(() => answered(makeOwnText({ revision: 2, content })));
    await save();
    await waitFor(() => expect(state()).toHaveTextContent('Sparad'));
    expect(screen.queryByTestId('save-failed')).not.toBeInTheDocument();
  });

  describe('saving again after a save that got no answer at all (entry BR4.2)', () => {
    /** Saves "Därför behövs byn!", with no answer and no way to look. Then writes a little more. */
    async function loseTheAnswer(revision: number | null) {
      const headlineBefore = revision === null ? '' : 'Därför behövs byn';
      if (revision === null) openNew();
      else await openStored();
      resource.saveOwnText.mockImplementationOnce(() => failed('network'));
      resource.getOwnText.mockImplementationOnce(() => failed('network'));
      await userEvent.type(headline(), '!');
      await save();
      expect(await screen.findByTestId('save-failed')).toHaveTextContent('Vi fick inget svar.');
      await userEvent.type(headline(), ' Mer');
      return `${headlineBefore}!`;
    }
    const lastSaved = () => resource.saveOwnText.mock.lastCall?.[0];

    it('goes on from its own save when that was done', async () => {
      const sent = await loseTheAnswer(1);
      const content = { ...stored.content, headline: sent };
      resource.getOwnText.mockImplementation(() => answered(makeOwnText({ revision: 2, content })));
      await save();
      await waitFor(() => expect(state()).toHaveTextContent('Sparad'));
      expect(lastSaved()).toMatchObject({ revision: 2, content: { headline: `${sent} Mer` } });
    });

    it.each([
      ['a text that was there', 1],
      ['a new text', null],
    ])('starts from the same place when it was not done: %s', async (_what, revision) => {
      await loseTheAnswer(revision);
      resource.getOwnText.mockImplementation(() => answered(revision === null ? null : stored));
      await save();
      await waitFor(() => expect(state()).toHaveTextContent('Sparad'));
      expect(lastSaved()).toMatchObject({ revision });
    });

    it('does not take somebody else’s change for its own', async () => {
      await loseTheAnswer(1);
      const content = { ...stored.content, headline: 'Från telefonen' };
      resource.getOwnText.mockImplementation(() => answered(makeOwnText({ revision: 2, content })));
      resource.saveOwnText.mockImplementationOnce(() =>
        answered({ outcome: 'conflict', changedAt: '2026-12-30T10:00:00+00:00' }),
      );
      await save();
      expect(await screen.findByTestId('conflict')).toBeInTheDocument();
      expect(lastSaved()).toMatchObject({ revision: 1 });
      expect(headline()).toHaveValue('Därför behövs byn! Mer');
    });

    it('saves nothing before it has been able to look', async () => {
      await loseTheAnswer(1);
      resource.getOwnText.mockImplementationOnce(() => failed('network'));
      await save();
      expect(await screen.findByTestId('save-failed')).toHaveTextContent('Vi fick inget svar.');
      expect(resource.saveOwnText).toHaveBeenCalledOnce();
    });
  });

  it('keeps the text and asks for the terms, when saving and when submitting (entry BR1.7)', async () => {
    const recheck = vi.fn().mockResolvedValue(undefined);
    renderAsContributor(<WriteTextPage id="t-1" isNew={false} />, undefined, recheck);
    await screen.findByLabelText('Rubrik');
    resource.submitOwnText.mockImplementationOnce(() => answered({ outcome: 'terms_required' }));
    await submit();
    expect(await screen.findByTestId('save-failed')).toHaveTextContent(
      'Texten är inte inskickad än. Skicka in den igen.',
    );
    expect(recheck).toHaveBeenCalledOnce();

    resource.saveOwnText.mockImplementationOnce(() => answered({ outcome: 'terms_required' }));
    await userEvent.type(headline(), '!');
    await save();
    expect(await screen.findByTestId('save-failed')).toHaveTextContent(
      'Texten är inte sparad än. Spara igen.',
    );
    expect(recheck).toHaveBeenCalledTimes(2);
    expect(headline()).toHaveValue('Därför behövs byn!');
    expect(state()).toHaveTextContent('Ej sparade ändringar');
  });

  it('looks after a lost answer to a submission too', async () => {
    resource.submitOwnText.mockImplementation(() => failed('network'));
    await openStored();
    resource.getOwnText.mockImplementation(() => answered(waiting));
    await submit();
    expect(await screen.findByTestId('text-submitted')).toBeInTheDocument();
  });

  it('keeps what was written to copy when the text was submitted in another tab', async () => {
    resource.saveOwnText.mockImplementation(() =>
      answered({ outcome: 'state_changed', text: waiting }),
    );
    const user = userEvent.setup();
    await openStored();
    await user.type(headline(), ' till');
    await save();
    expect(await screen.findByTestId('state-changed')).toHaveTextContent(
      'det du skrev är inte sparat',
    );
    expect(screen.getByTestId('text-to-read')).toHaveTextContent('Därför behövs byn');
    expect(screen.getByLabelText<HTMLTextAreaElement>('Det du skrev').value).toMatch(
      /^Därför behövs byn till\n\n/,
    );
    await user.click(screen.getByTestId('conflict-copy'));
    expect(await screen.findByTestId('conflict-copied')).toHaveTextContent('Din text är kopierad.');
    expect(await navigator.clipboard.readText()).toContain('Därför behövs byn till');
  });

  it('asks before the page is left with unsaved changes', async () => {
    await openStored();
    const leaving = () => !fireEvent(window, new Event('beforeunload', { cancelable: true }));
    expect(leaving()).toBe(false);
    await userEvent.type(headline(), '!');
    expect(leaving()).toBe(true);
  });

  it('has words for a text that is not there, and another try when it cannot be loaded', async () => {
    resource.getOwnText.mockImplementationOnce(() => failed('network'));
    resource.getOwnText.mockImplementation(() => answered(null));
    renderAsContributor(<WriteTextPage id="t-1" isNew={false} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Försök igen' }));
    expect(await screen.findByTestId('text-not-found')).toHaveTextContent('Texten finns inte.');
    expect(screen.getByTestId('to-texts')).toHaveAttribute('href', '/redaktion');
  });
});
