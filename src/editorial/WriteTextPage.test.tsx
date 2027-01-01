import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import { makeOwnText } from '../test/editorialFactories';
import { answered, failed, renderAsContributor } from '../test/editorialRender';
import type { OwnText, TextContent } from './contributorModel';

const resource = vi.hoisted(() => ({
  getOwnText: vi.fn(),
  markOpened: vi.fn(),
  saveOwnText: vi.fn(),
  submitOwnText: vi.fn(),
  takeBackText: vi.fn(),
  addPicture: vi.fn(),
  deleteOwnText: vi.fn(),
  getOwnChange: vi.fn(() => new Promise(() => {})),
  deleteOwnChange: vi.fn(),
}));
vi.mock('../resources/contributorResource', () => resource);
const prepareImage = vi.hoisted(() => vi.fn());
vi.mock('./imageFile', () => ({ prepareImage, IMAGE_TYPES: ['image/jpeg', 'image/webp'] }));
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

  it('suggests only what a contributor may choose, and has no Wikimedia Commons (BR4.4)', async () => {
    await openStored();
    const options = [...screen.getByLabelText<HTMLSelectElement>('Föreslå format').options].map(
      ({ value }) => value,
    );
    expect(options).toEqual(['', 'analysis', 'column', 'explainer', 'interview']);
    expect(screen.getByRole('button', { name: 'Bild' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Commons/ })).not.toBeInTheDocument();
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

  it.each([
    [
      'sv',
      ['Högst 300 tecken.', 'Högst 2 000 tecken.', 'Högst 200 000 tecken.'],
      'Högst 50 bilder i en text, och 100 uppladdade bilder per dygn.',
    ],
    [
      'en',
      ['At most 300 characters.', 'At most 2,000 characters.', 'At most 200,000 characters.'],
      'At most 50 images in a text, and 100 uploaded images in 24 hours.',
    ],
  ] as const)(
    'tells the limits before they are reached: %s (US-0214 FR4.3)',
    async (language, [forHeadline, forStandfirst, forBody], forPictures) => {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
      openNew();
      const described = (testId: string, limit: string) =>
        expect(screen.getByTestId(testId)).toHaveAccessibleDescription(
          expect.stringContaining(limit),
        );
      described('edit-headline', forHeadline);
      described('edit-standfirst', forStandfirst);
      described('edit-body', forBody);
      described('lead-image', forPictures);
      await userEvent.click(screen.getByTestId('format-image'));
      described('image-file', forPictures);
    },
  );

  it('says how long a text may be when it is too long (US-0214 FR4.3)', async () => {
    resource.saveOwnText.mockImplementation(() =>
      answered({
        outcome: 'problems',
        problems: ['headline', 'standfirst', 'body'].map((field) => ({
          field,
          reason: 'too_long',
        })),
      }),
    );
    await openStored();
    await userEvent.type(headline(), '!');
    await save();
    const list = await screen.findByTestId('problem-list');
    expect(list).toHaveTextContent('Rubriken får ha högst 300 tecken.');
    expect(list).toHaveTextContent('Ingressen får ha högst 2 000 tecken.');
    expect(list).toHaveTextContent('Texten får ha högst 200 000 tecken.');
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

/** Where the browser is, and what was sent along. */
function Place() {
  const { pathname, state: sent } = useLocation();
  return <output data-testid="place">{`${pathname} ${JSON.stringify(sent)}`}</output>;
}
const place = () => screen.getByTestId('place').textContent;

describe('pictures, preview and deleting (US2.3, US2.4, US2.5)', () => {
  const ADDRESS = '/bilder/t-1/a.webp';
  const prepared = new Blob(['y'], { type: 'image/webp' });
  const withPicture = makeOwnText({
    content: { ...stored.content, leadImageUrl: ADDRESS, leadImageAlt: 'En by' },
  });
  const choosePicture = () =>
    userEvent.upload(
      screen.getByTestId('lead-image'),
      new File(['x'], 'bild.jpg', { type: 'image/jpeg' }),
    );
  async function open(text: OwnText | null = stored) {
    resource.getOwnText.mockImplementation(() => answered(text));
    renderAsContributor(
      <>
        <WriteTextPage id="t-1" isNew={text === null} />
        <Place />
      </>,
      { path: '/redaktion/texter/t-1' },
    );
    if (!text || text.state === 'draft') await screen.findByLabelText('Rubrik');
    else await screen.findByTestId('read-text');
  }
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('scrollTo', vi.fn());
    prepareImage.mockImplementation(() => answered(prepared));
    resource.addPicture.mockImplementation(() => answered({ outcome: 'stored', address: ADDRESS }));
    resource.saveOwnText.mockImplementation(({ content }: { content: TextContent }) =>
      answered({ outcome: 'saved', text: makeOwnText({ content }) }),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('adds a main picture with description and credit, which go when it is removed', async () => {
    await open();
    expect(screen.queryByTestId('edit-lead-image-alt')).not.toBeInTheDocument();
    await choosePicture();
    expect(await screen.findByTestId('lead-image-shown')).toBeInTheDocument();
    expect(resource.addPicture).toHaveBeenCalledExactlyOnceWith('c-9', 't-1', prepared);
    expect(resource.saveOwnText).not.toHaveBeenCalled();
    await userEvent.type(screen.getByTestId('edit-lead-image-alt'), 'En by');
    await userEvent.type(screen.getByTestId('edit-lead-image-credit'), 'Foto: X');
    await save();
    const saved = () => resource.saveOwnText.mock.lastCall?.[0].content;
    expect(saved()).toMatchObject({
      leadImageUrl: ADDRESS,
      leadImageAlt: 'En by',
      leadImageCredit: 'Foto: X',
    });
    await userEvent.click(screen.getByTestId('lead-image-remove'));
    await save();
    expect(saved()).toMatchObject({ leadImageUrl: '', leadImageAlt: '', leadImageCredit: '' });
  });

  it('saves a new text before its first picture, and says so (pictures BR1.4)', async () => {
    await open(null);
    await userEvent.type(headline(), 'Ny');
    await choosePicture();
    expect(await screen.findByTestId('saved-for-picture')).toHaveTextContent('sparad som utkast');
    expect(await screen.findByTestId('lead-image-shown')).toBeInTheDocument();
    expect(resource.saveOwnText.mock.calls[0]?.[0]).toMatchObject({ revision: null });
    const [savedFirst] = resource.saveOwnText.mock.invocationCallOrder;
    expect(savedFirst).toBeLessThan(resource.addPicture.mock.invocationCallOrder[0] ?? 0);
    expect(headline()).toHaveValue('Ny');
    expect(state()).toHaveTextContent('Ej sparade ändringar');
  });

  it('uploads nothing when a new text cannot be saved first', async () => {
    resource.saveOwnText.mockImplementation(() => failed('unknown'));
    await open(null);
    await userEvent.type(headline(), 'Ny');
    await choosePicture();
    expect(await screen.findByText(/Texten sparades inte, så bilden/)).toBeInTheDocument();
    expect(resource.addPicture).not.toHaveBeenCalled();
    expect(headline()).toHaveValue('Ny');
  });

  it.each([
    ['text_full', 'Texten har redan 50 bilder.'],
    ['day_full', 'Du har laddat upp 100 bilder'],
    ['state_changed', 'texten är inte längre ett utkast'],
    ['not_found', 'texten är inte längre ett utkast'],
    ['terms_required', 'Bilden kunde inte laddas upp.'],
    ['no answer', 'Bilden kunde inte laddas upp.'],
  ])('keeps the picture that was there when a new one is refused: %s', async (outcome, words) => {
    resource.addPicture.mockImplementation(() =>
      outcome === 'no answer' ? failed('network') : answered({ outcome }),
    );
    await open(withPicture);
    await choosePicture();
    await waitFor(() =>
      expect(screen.getByTestId('lead-image')).toHaveAccessibleDescription(
        expect.stringContaining(words),
      ),
    );
    expect(screen.getByTestId('lead-image-shown')).toHaveAttribute('src', ADDRESS);
    expect(screen.getByTestId('edit-lead-image-alt')).toHaveValue('En by');
    expect(state()).toHaveTextContent('Sparad');
  });

  it('shows what is on the page in the preview, saved or not, at the same address (AC2.4.1)', async () => {
    await open(withPicture);
    await userEvent.type(headline(), ' nu');
    const before = place();
    await userEvent.click(screen.getByTestId('preview'));
    expect(screen.getByTestId('preview-banner')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Därför behövs byn nu');
    expect(screen.getByText('Nils Prov')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'En by' })).toBeInTheDocument();
    expect(place()).toBe(before);
    expect(resource.saveOwnText).not.toHaveBeenCalled();
    await userEvent.click(screen.getAllByRole('button', { name: /Tillbaka/ })[0]!);
    expect(screen.getByTestId('preview')).toHaveFocus();
    expect(headline()).toHaveValue('Därför behövs byn nu');
    expect(state()).toHaveTextContent('Ej sparade ändringar');
  });

  it('asks before it deletes, and then shows the list (US2.5)', async () => {
    resource.deleteOwnText.mockImplementation(() => answered({ outcome: 'deleted' }));
    await open();
    await userEvent.click(screen.getByTestId('delete-text'));
    await userEvent.click(screen.getByTestId('delete-cancel'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(resource.deleteOwnText).not.toHaveBeenCalled();
    await userEvent.click(screen.getByTestId('delete-text'));
    await userEvent.click(screen.getByTestId('delete-confirm'));
    await waitFor(() => expect(place()).toBe('/redaktion {"deleted":"done"}'));
  });

  it('has nothing to delete before the first save', async () => {
    await open(null);
    expect(screen.queryByTestId('delete-text')).not.toBeInTheDocument();
  });

  it('asks before the newer version replaces what is written, when deleting met another change', async () => {
    resource.deleteOwnText.mockImplementation(() =>
      answered({ outcome: 'conflict', changedAt: '2026-12-30T10:00:00Z' }),
    );
    await open();
    await userEvent.type(headline(), '!');
    await userEvent.click(screen.getByTestId('delete-text'));
    await userEvent.click(screen.getByTestId('delete-confirm'));
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await userEvent.click(await screen.findByTestId('delete-load'));
    expect(headline()).toHaveValue('Därför behövs byn!');
    confirm.mockReturnValue(true);
    await userEvent.click(screen.getByTestId('delete-load'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByLabelText('Rubrik')).toHaveValue('Därför behövs byn');
    confirm.mockRestore();
  });

  it('shows the text as it is when it was submitted in the meantime', async () => {
    resource.deleteOwnText.mockImplementation(() =>
      answered({ outcome: 'state_changed', text: waiting }),
    );
    await open();
    await userEvent.type(headline(), '!');
    await userEvent.click(screen.getByTestId('delete-text'));
    await userEvent.click(screen.getByTestId('delete-confirm'));
    expect(await screen.findByTestId('text-notice')).toHaveTextContent(
      'Texten är redan inskickad och kan inte raderas.',
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // What was written can still be copied.
    expect(screen.getByTestId('state-changed')).toHaveTextContent('Därför behövs byn!');
  });

  it('leads to Torgny instead when readers have seen the text (pictures BR4.3)', async () => {
    await open(makeOwnText({ oncePublic: true }));
    expect(screen.queryByTestId('delete-text')).not.toBeInTheDocument();
    expect(screen.getByTestId('once-public').querySelector('a')?.href).toMatch(/^mailto:/);
  });

  it('says so when readers saw the text after the page was opened', async () => {
    resource.deleteOwnText.mockImplementation(() => answered({ outcome: 'once_public' }));
    await open();
    await userEvent.type(headline(), '!');
    await userEvent.click(screen.getByTestId('delete-text'));
    await userEvent.click(screen.getByTestId('delete-confirm'));
    expect(await screen.findByTestId('text-notice')).toHaveTextContent('har varit publicerad');
    expect(screen.queryByTestId('delete-text')).not.toBeInTheDocument();
    expect(headline()).toHaveValue('Därför behövs byn!');
  });

  it('keeps what is written to copy when the text was deleted somewhere else', async () => {
    resource.saveOwnText.mockImplementation(() => answered({ outcome: 'not_found' }));
    await open();
    await userEvent.type(headline(), '!');
    await save();
    expect(await screen.findByTestId('text-gone')).toHaveTextContent('Texten finns inte längre');
    expect(headline()).toHaveValue('Därför behövs byn!');
  });

  it('links to a published text on the site (US2.2)', async () => {
    const articleAddress = '/articles/byn';
    await open(makeOwnText({ state: 'published', oncePublic: true, articleAddress }));
    expect(screen.getByTestId('open-on-site')).toHaveAttribute('href', articleAddress);
    expect(screen.getAllByText(/Skriv till/)).toHaveLength(1);
  });

  it('shows the day a declined text is deleted', async () => {
    await open(makeOwnText({ state: 'declined', deleteOn: '2027-12-31T08:00:00Z' }));
    expect(screen.getByTestId('read-text')).toHaveTextContent(/Raderas 31 december 2027/);
    expect(screen.queryByTestId('open-on-site')).not.toBeInTheDocument();
  });
});

describe('after a text is submitted (US3.2, US4.3, US4.4)', () => {
  const at = '2026-12-31T08:00:00Z';
  const returned = makeOwnText({
    state: 'returned',
    revision: 5,
    changedByEditor: true,
    record: { kind: 'returned', at, comment: 'Skriv om\n<b>början</b>.' },
  });
  const taken = makeOwnText({ revision: 3, record: { kind: 'taken_back', at } });
  const title = () => screen.getByRole('heading', { level: 1 }).parentElement;
  const takeBack = () => userEvent.click(screen.getByTestId('take-back'));
  async function open(text = waiting) {
    resource.getOwnText.mockImplementation(() => answered(text));
    renderAsContributor(<WriteTextPage id="t-1" isNew={false} />);
    await screen.findByTestId('text-state');
  }
  beforeEach(() => vi.resetAllMocks());

  it('takes back without a question, and goes on writing', async () => {
    resource.takeBackText.mockImplementation(() =>
      answered({ outcome: 'taken_back', text: taken }),
    );
    await open();
    await takeBack();
    expect(resource.takeBackText).toHaveBeenCalledWith('c-9', 't-1');
    expect(await screen.findByTestId('text-notice')).toHaveTextContent(
      'Texten är ett utkast igen.',
    );
    expect(headline()).toHaveValue('Därför behövs byn');
    expect(screen.getByTestId('text-state')).toHaveTextContent('Utkast');
    expect(title()).toHaveFocus();
    expect(screen.queryByTestId('from-editors')).not.toBeInTheDocument();
  });

  it('says that an editor has made changes in what was taken back', async () => {
    const text = { ...taken, changedByEditor: true };
    resource.takeBackText.mockImplementation(() => answered({ outcome: 'taken_back', text }));
    await open();
    await takeBack();
    expect(await screen.findByTestId('from-editors')).toHaveTextContent(
      /^En redaktör har ändrat i texten\.$/,
    );
  });

  it.each([
    ['returned', 'returnerad', true],
    ['declined', 'avböjd', false],
    ['scheduled', 'schemalagd', false],
    ['published', 'publicerad', false],
  ] as const)('says that an editor was first: %s', async (state, word, canWrite) => {
    const text = makeOwnText({ state, publishAt: at });
    resource.takeBackText.mockImplementation(() => answered({ outcome: 'state_changed', text }));
    await open();
    await takeBack();
    expect(await screen.findByTestId('text-notice')).toHaveTextContent(
      `En redaktör hann före: texten är ${word}.`,
    );
    expect(Boolean(screen.queryByLabelText('Rubrik'))).toBe(canWrite);
    expect(screen.queryByTestId('take-back')).not.toBeInTheDocument();
  });

  it('looks after a lost answer, and never says more than it knows (decisions NFR7)', async () => {
    resource.takeBackText.mockImplementation(() => failed('network'));
    await open();
    resource.getOwnText.mockImplementationOnce(() => failed('network'));
    await takeBack();
    expect(await screen.findByRole('alert')).toHaveTextContent('vi vet inte om texten är');
    await takeBack();
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Texten togs inte tillbaka.'),
    );
    resource.getOwnText.mockImplementation(() => answered(taken));
    await takeBack();
    expect(await screen.findByTestId('text-notice')).toHaveTextContent('ett utkast igen');
  });

  it('shows the comment first on a returned text, which is saved and submitted again', async () => {
    resource.saveOwnText.mockImplementation(({ content }: { content: TextContent }) =>
      answered({ outcome: 'saved', text: { ...returned, revision: 6, content } }),
    );
    resource.submitOwnText.mockImplementation(() =>
      answered({ outcome: 'submitted', text: waiting }),
    );
    await open(returned);
    expect(screen.getByTestId('text-state')).toHaveTextContent('Returnerad');
    expect(screen.getByRole('region', { name: 'Kommentar från redaktionen' })).toHaveTextContent(
      'En redaktör har ändrat i texten.',
    );
    expect(screen.getByTestId('record-comment').textContent).toBe('Skriv om\n<b>början</b>.');
    const order = screen.getByTestId('from-editors').compareDocumentPosition(headline());
    expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await userEvent.type(headline(), '!');
    await submit();
    expect(await screen.findByTestId('text-submitted')).toBeInTheDocument();
    expect(resource.saveOwnText.mock.calls[0]?.[0]).toMatchObject({ revision: 5 });
    expect(resource.submitOwnText).toHaveBeenCalledWith('c-9', 't-1', 6);
  });

  describe('a text that was taken down (US5.4)', () => {
    const down = makeOwnText({
      revision: 4,
      record: { kind: 'taken_down', at },
      takenDownAt: at,
      takeDownUnseen: true,
    });

    it.each([
      ['taken_down', 'Texten avpublicerades 31 december 2026 kl. 09:00.'],
      ['time_cancelled', 'Tiden för texten togs bort 31 december 2026 kl. 09:00.'],
    ] as const)('says so above the form, and that it was read: %s', async (kind, words) => {
      // Nothing is said when that is not noted: Mina texter then says it once more.
      resource.markOpened.mockImplementation(() => failed('network'));
      await open({ ...down, record: { kind, at } });
      expect(screen.getByTestId('was-taken-down')).toHaveTextContent(words);
      expect(screen.getByTestId('was-taken-down')).toHaveTextContent('skicka in den igen');
      expect(headline()).toBeEnabled();
      await waitFor(() => expect(resource.markOpened).toHaveBeenCalledWith('c-9', 't-1'));
      expect(resource.markOpened).toHaveBeenCalledOnce();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('notes nothing when it was opened before, or was never taken down', async () => {
      await open({ ...down, takeDownUnseen: false });
      expect(screen.getByTestId('was-taken-down')).toBeInTheDocument();
      cleanup();
      await open(makeOwnText());
      expect(screen.queryByTestId('was-taken-down')).not.toBeInTheDocument();
      expect(resource.markOpened).not.toHaveBeenCalled();
    });

    it('says when an editor has published it again, and keeps what was written to copy (after BR4.1)', async () => {
      const published = makeOwnText({ state: 'published', revision: 5, publishAt: at });
      resource.saveOwnText.mockImplementation(() =>
        answered({ outcome: 'state_changed', text: published }),
      );
      await open({ ...down, takeDownUnseen: false });
      await userEvent.type(headline(), ' nu');
      await save();
      expect(await screen.findByTestId('text-notice')).toHaveTextContent(
        'Texten är publicerad igen och kan inte ändras här.',
      );
      expect(screen.queryByLabelText('Rubrik')).not.toBeInTheDocument();
      expect(screen.getByTestId('state-changed')).toHaveTextContent('Det du skrev');
      expect(screen.getByTestId('state-changed')).not.toHaveTextContent('inte ett utkast');
    });
  });

  it.each([
    [
      'sv',
      'Redaktionen får ett mejl när du skickar in en text, men högst tre per dygn om just dina texter. Skickar du in fler gånger kommer texten ändå fram och syns i redaktionens verktyg.',
    ],
    [
      'en',
      "The editors get an e-mail when you submit a text, but at most three in 24 hours about your texts in particular. If you submit more often, your text still arrives and is shown in the editors' tool.",
    ],
  ])(
    'says how many e-mails are sent, before the text is submitted: %s',
    async (language, words) => {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
      await open(makeOwnText());
      window.localStorage.clear();
      expect(screen.getByTestId('mail-limit').textContent).toBe(words);
    },
  );

  it('shows a declined text to read only, with the comment', async () => {
    await open(
      makeOwnText({
        state: 'declined',
        record: { kind: 'declined', at, comment: 'Inte för oss.' },
      }),
    );
    expect(screen.getByTestId('read-text')).toHaveTextContent(/Avböjd 31 december 2026/);
    expect(screen.getByTestId('from-editors')).toHaveTextContent('Inte för oss.');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('ask-for-change')).not.toBeInTheDocument();
  });

  it('says where to write about changes before the text is public', async () => {
    await open(makeOwnText({ state: 'scheduled', publishAt: at }));
    expect(screen.getByTestId('read-text')).toHaveTextContent('Publiceras 31 december 2026');
    expect(screen.getByTestId('ask-for-change').querySelector('a')?.href).toMatch(/^mailto:/);
    expect(screen.queryByTestId('change-text')).not.toBeInTheDocument();
  });

  it('leads to a change of a published text, and says who can take it away (US-0211 FR1.1)', async () => {
    await open(makeOwnText({ state: 'published', publishAt: at }));
    expect(screen.getByTestId('read-text')).toHaveTextContent('Publicerad 31 december 2026');
    const link = screen.getByRole('link', { name: 'Ändra texten' });
    expect(link).toHaveAttribute('href', '/redaktion/texter/t-1/andring');
    expect(screen.getByTestId('ask-to-remove').querySelector('a')?.href).toMatch(/^mailto:/);
    expect(screen.queryByTestId('changed-by-editors')).not.toBeInTheDocument();
  });

  it('shows a change that is there, and that editors changed the text (US-0211 FR5.3, FR5.4)', async () => {
    await open(
      makeOwnText({
        state: 'published',
        publishAt: at,
        changedByEditorsAt: '2027-01-05T09:12:00Z',
        change: { state: 'waiting', at, closed: false },
      }),
    );
    expect(screen.getByTestId('change-state')).toHaveTextContent('Ändring väntar');
    expect(screen.getByRole('link', { name: 'Öppna ändringen' })).toBeInTheDocument();
    expect(screen.getByTestId('changed-by-editors')).toHaveTextContent(
      'En redaktör ändrade den publicerade texten 5 januari 2027',
    );
  });

  it('keeps a change beside the draft when the text was taken down (US-0211 FR4.4)', async () => {
    await open(
      makeOwnText({
        state: 'draft',
        oncePublic: true,
        takenDownAt: at,
        change: { state: 'draft', at, closed: true },
      }),
    );
    expect(screen.getByTestId('kept-change')).toHaveTextContent(
      'Ändringen som inte hann publiceras',
    );
    expect(headline()).toBeInTheDocument();
  });
});
