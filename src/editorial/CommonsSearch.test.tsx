import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import { EMPTY_CONTENT, type CommonsResult } from './model';

const searchCommons = vi.hoisted(() => vi.fn());
const pickCommonsImage = vi.hoisted(() => vi.fn());
const suggestCommonsWords = vi.hoisted(() => vi.fn());
const uploadImage = vi.hoisted(() => vi.fn());
const prepareImage = vi.hoisted(() => vi.fn());
vi.mock('../resources/editorialResource', () => ({
  searchCommons,
  pickCommonsImage,
  suggestCommonsWords,
  uploadImage,
}));
vi.mock('./imageFile', () => ({
  prepareImage,
  IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
}));
const { CommonsSearch } = await import('./CommonsSearch');
const { DetailFields } = await import('./ArticleFields');

const PAGE = 'https://commons.wikimedia.org/wiki/File:Riksdagshuset.jpg';
const STORED = 'https://exempel.supabase.co/storage/v1/object/public/images/a.webp';

const result = (title: string, available = true): CommonsResult => ({
  title,
  thumbUrl: `https://upload.wikimedia.org/thumb/${title}`,
  pageUrl: PAGE,
  ...(available && { author: 'Anna Ek', licence: 'CC BY-SA 4.0' }),
  available,
});

const PICKED = {
  outcome: 'picked' as const,
  url: STORED,
  credit: 'Foto: Anna Ek, CC BY-SA 4.0, via Wikimedia Commons',
  sourceUrl: PAGE,
  alt: 'Riksdagshuset i Stockholm',
};

function open(articleId?: string) {
  const onPick = vi.fn();
  const onClose = vi.fn();
  renderAsEditor(
    <CommonsSearch articleId={articleId} language="sv" onPick={onPick} onClose={onClose} />,
  );
  return { onPick, onClose };
}

async function searchFor(words: string) {
  await userEvent.type(screen.getByLabelText('Sökord'), words);
  await userEvent.click(screen.getByRole('button', { name: 'Sök' }));
}

describe('the Commons search (US-0614)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    searchCommons.mockReturnValue(
      answered({
        outcome: 'found',
        results: [result('Riksdagshuset.jpg'), result('Stängd.jpg', false)],
        next: 12,
      }),
    );
    pickCommonsImage.mockReturnValue(answered(PICKED));
  });

  it('FR1.2, FR1.4, NFR5: each result says its title, author and licence, and one without them cannot be picked', async () => {
    open();
    await searchFor('riksdagen');
    expect(searchCommons).toHaveBeenCalledWith('riksdagen', 0);
    expect(
      screen.getByRole('radio', { name: 'Riksdagshuset.jpg Anna Ek, CC BY-SA 4.0' }),
    ).toBeEnabled();
    expect(screen.getByRole('radio', { name: /Stängd\.jpg Kan inte användas/ })).toBeDisabled();
  });

  it('FR1.5: fetches more results for the same search, after the ones shown', async () => {
    open();
    await searchFor('riksdagen');
    searchCommons.mockReturnValue(
      answered({ outcome: 'found', results: [result('Tredje.jpg')], next: null }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Fler resultat' }));
    expect(searchCommons).toHaveBeenLastCalledWith('riksdagen', 12);
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.queryByRole('button', { name: 'Fler resultat' })).not.toBeInTheDocument();
  });

  it('FR2.1, FR2.2: a picked image comes back with its stored address, credit, Commons page and alt text', async () => {
    const { onPick } = open();
    await searchFor('riksdagen');
    await userEvent.click(screen.getByRole('radio', { name: /^Riksdagshuset\.jpg/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Använd bilden' }));
    expect(pickCommonsImage).toHaveBeenCalledWith('Riksdagshuset.jpg', 'sv');
    expect(onPick).toHaveBeenCalledWith({
      url: STORED,
      alt: 'Riksdagshuset i Stockholm',
      credit: PICKED.credit,
      sourceUrl: PAGE,
      noHelp: undefined,
    });
  });

  it('FR2.1: a PNG is drawn again and stored as an uploaded file', async () => {
    const prepared = new Blob(['x'], { type: 'image/webp' });
    pickCommonsImage.mockReturnValue(answered({ ...PICKED, url: undefined, png: 'AQID' }));
    prepareImage.mockResolvedValue({ ok: true, data: prepared });
    uploadImage.mockReturnValue(answered(STORED));
    const { onPick } = open();
    await searchFor('karta');
    await userEvent.click(screen.getByRole('radio', { name: /^Riksdagshuset\.jpg/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Använd bilden' }));
    expect(prepareImage.mock.calls[0]?.[0]).toMatchObject({ type: 'image/png', size: 3 });
    expect(uploadImage).toHaveBeenCalledWith(prepared);
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ url: STORED }));
  });

  it('FR2.4, FR5.2: when the copy fails, nothing is picked and the editor is told why', async () => {
    pickCommonsImage.mockReturnValue(answered({ outcome: 'not_stored' }));
    const { onPick } = open();
    await searchFor('riksdagen');
    await userEvent.click(screen.getByRole('button', { name: 'Använd bilden' }));
    expect(screen.getByTestId('commons-choose')).toHaveTextContent('Välj en bild först.');
    await userEvent.click(screen.getByRole('radio', { name: /^Riksdagshuset\.jpg/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Använd bilden' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Ingenting i artikeln har ändrats.');
    expect(onPick).not.toHaveBeenCalled();
  });

  it('FR5.1: when Commons is busy, the editor can try again', async () => {
    searchCommons.mockReturnValueOnce(answered({ outcome: 'busy' }));
    open();
    await searchFor('riksdagen');
    expect(screen.getByRole('alert')).toHaveTextContent('Wikimedia Commons är upptaget');
    await userEvent.click(screen.getByRole('button', { name: 'Försök igen' }));
    expect(searchCommons).toHaveBeenCalledTimes(2);
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  it('a lost connection is said as such', async () => {
    searchCommons.mockReturnValue(failed('network'));
    open();
    await searchFor('riksdagen');
    expect(screen.getByRole('alert')).toHaveTextContent('Det gick inte att nå Torgnys server.');
  });

  it('FR4.1: suggests search words for a saved article, which search when chosen', async () => {
    suggestCommonsWords.mockReturnValue(
      answered({ outcome: 'suggested', words: ['riksdagshuset', 'valet'] }),
    );
    open('article-1');
    expect(suggestCommonsWords).toHaveBeenCalledWith('article-1');
    const words = await screen.findByRole('group', { name: 'Förslag på sökord' });
    await userEvent.click(within(words).getByRole('button', { name: 'valet' }));
    expect(searchCommons).toHaveBeenCalledWith('valet', 0);
    expect(screen.getByLabelText('Sökord')).toHaveValue('valet');
  });

  it('FR4.4: without AI help the search still works, and the tool says why in one line', async () => {
    suggestCommonsWords.mockReturnValue(answered({ outcome: 'no_help', reason: 'budget' }));
    open('article-1');
    expect(await screen.findByTestId('commons-no-help')).toHaveTextContent(
      'Månadens AI-budget är slut. Sök med egna ord.',
    );
    await searchFor('riksdagen');
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  it('NFR5: Escape closes it', async () => {
    const { onClose } = open();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});

describe('the lead image from Commons (FR2.2, FR3.2)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    searchCommons.mockReturnValue(
      answered({ outcome: 'found', results: [result('Riksdagshuset.jpg')], next: null }),
    );
    pickCommonsImage.mockReturnValue(answered({ ...PICKED, alt: undefined, noHelp: 'ai_failed' }));
  });

  function fields(content = EMPTY_CONTENT) {
    const onChange = vi.fn();
    renderAsEditor(
      <DetailFields
        content={content}
        onChange={onChange}
        slugLocked={false}
        problems={[]}
        contributors={[]}
        contributorsFailed={false}
        onContributorSaved={vi.fn()}
        articles={[]}
        isWrittenDraft={false}
      />,
    );
    return onChange;
  }

  it('fills in the address, credit and Commons page, and leaves the alt text to the editor', async () => {
    const onChange = fields();
    await userEvent.click(screen.getByRole('button', { name: 'Hitta bild på Wikimedia Commons' }));
    await searchFor('riksdagen');
    await userEvent.click(screen.getByRole('radio', { name: /^Riksdagshuset\.jpg/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Använd bilden' }));
    await waitFor(() => expect(screen.queryByTestId('commons-dialog')).not.toBeInTheDocument());
    expect(onChange).toHaveBeenCalledWith({
      leadImageUrl: STORED,
      leadImageAlt: '',
      leadImageCredit: PICKED.credit,
      leadImageSourceUrl: PAGE,
    });
  });

  it('shows the Commons page read-only, with a way to remove it', async () => {
    const onChange = fields({ ...EMPTY_CONTENT, leadImageUrl: STORED, leadImageSourceUrl: PAGE });
    expect(screen.getByTestId('edit-lead-image-source')).toHaveAttribute('href', PAGE);
    await userEvent.click(screen.getByRole('button', { name: 'Ta bort länken till Commons' }));
    expect(onChange).toHaveBeenCalledWith({ leadImageSourceUrl: '' });
  });
});
