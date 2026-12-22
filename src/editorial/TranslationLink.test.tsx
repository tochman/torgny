import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import { makeTranslationLink } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { TranslationOverview } from './model';

const resource = vi.hoisted(() => ({
  getTranslation: vi.fn(),
  setTranslation: vi.fn(),
  removeTranslation: vi.fn(),
}));
vi.mock('../resources/editorialResource', () => resource);
const { TranslationLink } = await import('./TranslationLink');
const { useLoaded } = await import('./useLoaded');

const NOT_LINKED: TranslationOverview = {
  originals: [
    { id: 'a-2', headline: 'Värmen', state: 'published' },
    { id: 'a-3', headline: 'Skolan', state: 'draft' },
  ],
};
const LINKED: TranslationOverview = { link: makeTranslationLink(), originals: [] };

/** Loads as the article's page does. */
function Section({ locked = false }: { locked?: boolean }) {
  const loaded = useLoaded<TranslationOverview | null>(resource.getTranslation);
  return <TranslationLink articleId="a-1" loaded={loaded} locked={locked} />;
}
const show = (overview: TranslationOverview, locked = false) => {
  resource.getTranslation.mockImplementation(() => answered(overview));
  renderAsEditor(<Section locked={locked} />);
};

describe('the language versions of an article (translations FR1, FR2)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.localStorage.clear();
  });

  it('links the article to an original, with a mark that the editor must choose (FR1.1, FR1.2, FR2.1)', async () => {
    resource.setTranslation.mockImplementation(() =>
      answered({ outcome: 'done', overview: LINKED }),
    );
    show(NOT_LINKED);
    const original = await screen.findByLabelText('Artikeln är en översättning av');
    expect(
      within(original)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Välj original', 'Värmen (Publicerad)', 'Skolan (Utkast)']);
    await userEvent.selectOptions(original, 'a-2');
    expect(screen.getByTestId('translation-connect')).toBeDisabled();
    await userEvent.selectOptions(
      screen.getByLabelText('Så är översättningen gjord'),
      'maskinöversatt',
    );
    await userEvent.click(screen.getByTestId('translation-connect'));

    expect(resource.setTranslation).toHaveBeenCalledWith('a-1', 'a-2', 'machine');
    expect(await screen.findByTestId('translation-message')).toHaveTextContent(
      'Artiklarna är kopplade.',
    );
    expect(screen.getByTestId('translation-other')).toHaveTextContent(
      'Artikeln är en översättning av:',
    );
    expect(screen.getByRole('link', { name: 'Värmen' })).toHaveAttribute(
      'href',
      '/redaktion/artiklar/a-2',
    );
    expect(screen.getByTestId('translation-other-state')).toHaveTextContent('Publicerad');
    expect(screen.getByTestId('translation-marked')).toHaveTextContent(
      'Översättningen är maskinöversatt. Märkt 16 december 2026 kl. 09:00 av Anna.',
    );
    // The button that was used is gone: the keyboard stays in the section (NFR2).
    expect(screen.getByRole('heading', { name: 'Artikelns andra språk' })).toHaveFocus();
  });

  it('says so when there is nothing to choose (FR1.2)', async () => {
    show({ originals: [] });
    expect(await screen.findByTestId('translation-none')).toHaveTextContent(
      'Det finns ingen artikel att välja.',
    );
    expect(screen.queryByTestId('translation-connect')).not.toBeInTheDocument();
  });

  it.each([
    [{ translationChanged: true }, ['Översättningens text har ändrats']],
    [{ originalChanged: true }, ['Originalets text har ändrats']],
    [
      { translationChanged: true, originalChanged: true },
      ['Översättningens text har ändrats', 'Originalets text har ändrats'],
    ],
  ])('says which text has changed since the mark was set: %o (FR2.3)', async (changed, texts) => {
    show({ link: makeTranslationLink(changed), originals: [] });
    const warning = await screen.findByTestId('translation-changed');
    for (const text of texts) expect(warning).toHaveTextContent(text);
    expect(warning.textContent?.match(/har ändrats/g)).toHaveLength(texts.length);
  });

  it('sets the same mark again, which takes the warning away (FR2.1, FR2.3)', async () => {
    resource.setTranslation.mockImplementation(() =>
      answered({ outcome: 'done', overview: LINKED }),
    );
    show({ link: makeTranslationLink({ originalChanged: true }), originals: [] });
    expect(await screen.findByLabelText('Så är översättningen gjord')).toHaveDisplayValue(
      'maskinöversatt',
    );
    await userEvent.click(screen.getByTestId('translation-set-mark'));
    expect(resource.setTranslation).toHaveBeenCalledWith('a-1', 'a-2', 'machine');
    expect(await screen.findByText('Märkningen är sparad.')).toBeInTheDocument();
    expect(screen.queryByTestId('translation-changed')).not.toBeInTheDocument();
  });

  it('calls the original an original, and can remove the link from there, but asks first (FR1.3, FR1.4)', async () => {
    resource.removeTranslation.mockImplementation(() =>
      answered({ outcome: 'done', overview: NOT_LINKED }),
    );
    show({ link: makeTranslationLink({ role: 'original' }), originals: [] });
    expect(await screen.findByTestId('translation-other')).toHaveTextContent(
      'Artikeln är originalet till:',
    );
    // The mark belongs to the translation, and is set on its page.
    expect(screen.queryByTestId('translation-set-mark')).not.toBeInTheDocument();

    await userEvent.click(screen.getByTestId('translation-remove'));
    await userEvent.click(screen.getByTestId('confirm-cancel'));
    expect(resource.removeTranslation).not.toHaveBeenCalled();
    await userEvent.click(screen.getByTestId('translation-remove'));
    await userEvent.click(screen.getByTestId('confirm-ok'));
    expect(resource.removeTranslation).toHaveBeenCalledWith('a-1');
    expect(await screen.findByText('Kopplingen är borttagen.')).toBeInTheDocument();
    expect(screen.getByTestId('translation-original')).toBeInTheDocument();
  });

  it('shows the link of an archived article, and changes nothing (FR1.4)', async () => {
    show(LINKED, true);
    expect(await screen.findByTestId('translation-other-link')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it.each([
    ['not_found', 'finns inte längre'],
    ['archived', 'är arkiverad'],
    ['same_language', 'på samma språk'],
    ['origin_protected', 'extern analys'],
    ['already_linked', 'redan kopplad'],
    [null, 'osäkert om ändringen gick fram'],
  ])('explains the answer %s, and shows how it is now (FR1.2)', async (outcome, words) => {
    resource.setTranslation.mockImplementation(() =>
      outcome ? answered({ outcome }) : failed('network'),
    );
    show(NOT_LINKED);
    await userEvent.selectOptions(await screen.findByTestId('translation-original'), 'a-2');
    await userEvent.selectOptions(screen.getByTestId('translation-mark'), 'reviewed');
    // Somebody else has linked it meanwhile.
    resource.getTranslation.mockImplementation(() => answered({ originals: [] }));
    await userEvent.click(screen.getByTestId('translation-connect'));
    expect(await screen.findByRole('alert')).toHaveTextContent(words);
    expect(await screen.findByTestId('translation-none')).toBeInTheDocument();
  });

  it('offers another try when it cannot be loaded, and speaks English (NFR3)', async () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    resource.getTranslation.mockImplementation(() => failed('network'));
    renderAsEditor(<Section />);
    expect(await screen.findByTestId('load-error')).toHaveTextContent(
      'The language versions could not be loaded.',
    );
    resource.getTranslation.mockImplementation(() => answered(LINKED));
    await userEvent.click(screen.getByTestId('load-retry'));
    expect(await screen.findByTestId('translation-marked')).toHaveTextContent(
      'The translation is machine translated.',
    );
  });
});
