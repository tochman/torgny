import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  makeArticleVersion,
  makeContent,
  makeEditorialArticle,
  makeEditorialContributor,
  makeListItem,
} from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { VersionsDialogProps } from './VersionsDialog';

const resource = vi.hoisted(() => ({
  listArticleVersions: vi.fn(),
  listEditorialArticles: vi.fn(),
}));
vi.mock('../resources/editorialResource', () => resource);
const { VersionsDialog } = await import('./VersionsDialog');

function show(props: Partial<VersionsDialogProps> = {}) {
  const all: VersionsDialogProps = {
    article: makeEditorialArticle({ state: 'published' }),
    content: makeContent(),
    hasUnsaved: false,
    busy: false,
    contributors: [makeEditorialContributor()],
    onRestore: vi.fn(),
    onClose: vi.fn(),
    ...props,
  };
  renderAsEditor(<VersionsDialog {...all} />);
  return all;
}
const has = (...versions: ReturnType<typeof makeArticleVersion>[]) =>
  resource.listArticleVersions.mockImplementation(() => answered(versions));

describe('comparing with earlier versions (US-0609)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('lists every version with what happened, when and by whom, and compares the chosen one (FR1.1, FR1.2)', async () => {
    has(
      makeArticleVersion({ id: 9, action: 'changes_published', at: '2026-12-02T10:00:00Z' }),
      makeArticleVersion({ id: 5, action: 'scheduled', actor: 'Erik' }, { headline: 'Tidig' }),
      makeArticleVersion({ id: 2, action: 'imported', actor: undefined }, { headline: 'Äldst' }),
    );
    show();
    const list = await screen.findByLabelText('Version');
    expect(resource.listArticleVersions).toHaveBeenCalledWith('a-1');
    expect(
      within(list)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual([
      'Ändringar publicerade 2 december 2026 kl. 11:00 av Anna',
      'Schemalagd 1 december 2026 kl. 11:00 av Erik, för publicering 1 december 2026 kl. 11:00',
      'Inläst 1 december 2026 kl. 11:00',
    ]);
    // The newest one is what is in the form: nothing differs, and there is nothing to put back (FR2.4).
    expect(screen.getByTestId('version-same')).toBeInTheDocument();
    expect(screen.queryByTestId('version-restore')).not.toBeInTheDocument();
    await userEvent.selectOptions(list, '2');
    expect(screen.getByTestId('version-text')).toHaveTextContent('Äldst');
  });

  it('marks words with more than colour, also for a screen reader (FR2.2, NFR2)', async () => {
    has(makeArticleVersion({}, { headline: 'En gammal rubrik' }));
    show({ content: makeContent({ headline: 'En ny rubrik' }) });
    const text = await screen.findByTestId('version-text');
    expect(within(text).getByRole('deletion')).toHaveTextContent('Struket: gammal');
    expect(within(text).getByRole('insertion')).toHaveTextContent('Nytt: ny');
    expect(within(text).getByRole('deletion')).toHaveClass('line-through');
    expect(within(text).getByRole('insertion')).toHaveClass('underline');
    expect(resource.listEditorialArticles).not.toHaveBeenCalled();
  });

  it('shows the other fields before and after in words, also what is gone (FR2.3, FR2.5)', async () => {
    resource.listEditorialArticles.mockImplementation(() =>
      answered([makeListItem({ id: 'p-1', headline: 'Andra sidan' })]),
    );
    has(
      makeArticleVersion(
        { id: 2 },
        {
          format: 'opposing_view',
          pairedArticleId: 'p-1',
          contributorId: 'c-9',
          sections: ['debatt', 'eu'],
          leadImageUrl: '/images/a.webp',
          leadImageAlt: 'En bild',
        },
      ),
      makeArticleVersion({ id: 1 }, { format: 'opposing_view', pairedArticleId: 'p-9' }),
    );
    show({ content: makeContent({ topic: 'Energi' }) });
    const field = (name: string) => screen.getByTestId(`version-field-${name}`);
    expect(await screen.findByText('Rubrik, ingress och text är likadana.')).toBeInTheDocument();
    expect(field('sections')).toHaveTextContent('I versionen: EU, DebattNu: EU');
    expect(field('topic')).toHaveTextContent('I versionen: TomtNu: Energi');
    expect(field('contributorId')).toHaveTextContent('Borttagen skribentNu: Bart Ketling');
    expect(field('pairedArticleId')).toHaveTextContent('I versionen: Andra sidanNu: Tomt');
    expect(within(field('leadImageUrl')).getByRole('img', { name: 'En bild' })).toHaveAttribute(
      'src',
      '/images/a.webp',
    );
    expect(screen.queryByTestId('version-field-slug')).not.toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Version'), '1');
    expect(field('pairedArticleId')).toHaveTextContent('Borttagen artikel');
  });

  it.each([
    ['an archived article', { archived: true }, 'Artikeln är arkiverad'],
    [
      'an external analysis',
      { analysis: { id: 'n-1', version: 'v', sourceName: 'Riksdagsmonitor' } },
      'publicerar en analys oförändrad',
    ],
  ])('compares %s but does not offer to put anything back (FR2.6, FR3.5)', async (_, part, why) => {
    has(makeArticleVersion({}, { headline: 'Förr' }));
    show({ article: makeEditorialArticle(part) });
    expect(await screen.findByTestId('version-text')).toHaveTextContent('Förr');
    expect(screen.getByTestId('version-not-restorable')).toHaveTextContent(why);
    expect(screen.queryByTestId('version-restore')).not.toBeInTheDocument();
  });

  it('says why nothing can be put back when only the address differs (FR3.3)', async () => {
    has(makeArticleVersion({}, { slug: 'forr' }));
    show();
    expect(await screen.findByTestId('version-not-restorable')).toHaveTextContent(
      'Det som skiljer kan inte läggas tillbaka.',
    );
    expect(screen.queryByTestId('version-restore')).not.toBeInTheDocument();
  });

  it('cannot put a version back while something is being saved', async () => {
    has(makeArticleVersion({}, { headline: 'Förr' }));
    show({ busy: true });
    expect(await screen.findByTestId('version-restore')).toBeDisabled();
  });

  it('says that nothing has been published yet, and closes', async () => {
    has();
    const { onClose } = show();
    expect(await screen.findByTestId('versions-none')).toHaveTextContent(
      'Inget har publicerats än',
    );
    await userEvent.click(screen.getByTestId('versions-close'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('says when the versions or the articles cannot be fetched, and tries again (FR4.1)', async () => {
    resource.listArticleVersions.mockImplementationOnce(() => failed('network'));
    show();
    expect(await screen.findByTestId('load-error')).toHaveTextContent(
      'De tidigare versionerna kunde inte hämtas.',
    );
    has(makeArticleVersion({}, { format: 'opposing_view', pairedArticleId: 'p-1' }));
    resource.listEditorialArticles.mockImplementationOnce(() => failed('invalid_data'));
    await userEvent.click(screen.getByTestId('load-retry'));
    expect(await screen.findByTestId('load-error')).toBeInTheDocument();
    expect(resource.listEditorialArticles).toHaveBeenCalledOnce();
    resource.listEditorialArticles.mockImplementation(() => answered([]));
    await userEvent.click(screen.getByTestId('load-retry'));
    expect(await screen.findByTestId('version-fields')).toBeInTheDocument();
    expect(screen.queryByTestId('load-error')).not.toBeInTheDocument();
  });
});
