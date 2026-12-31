import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeListItem } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';

const listEditorialArticles = vi.hoisted(() => vi.fn());
vi.mock('../resources/editorialResource', () => ({ listEditorialArticles }));
const { ArticleListPage } = await import('./ArticleListPage');
const { lastListSearch } = await import('./paths');

const ARTICLES = [
  makeListItem({
    id: 'a',
    headline: 'Ett utkast',
    contributorName: undefined,
    language: undefined,
  }),
  makeListItem({
    id: 'b',
    headline: 'Snart ute',
    state: 'scheduled',
    publishedAt: '2026-12-24T14:00:00Z',
  }),
  makeListItem({
    id: 'c',
    headline: 'Ute nu',
    state: 'published',
    publishedAt: '2026-12-01T07:00:00Z',
  }),
  makeListItem({ id: 'd', headline: 'Ändrad efteråt', state: 'published', hasChanges: true }),
];
const headlines = () => screen.queryAllByTestId('article-row-link').map((link) => link.textContent);

describe('the article list (FR2)', () => {
  beforeEach(() => {
    listEditorialArticles.mockReset();
    listEditorialArticles.mockImplementation(() => answered(ARTICLES));
  });

  it('shows headline, format, language, author, the last change and state, in the given order (FR2.1, FR2.2)', async () => {
    renderAsEditor(<ArticleListPage />);
    const rows = await screen.findAllByTestId('article-row');
    expect(headlines()).toEqual(['Ett utkast', 'Snart ute', 'Ute nu', 'Ändrad efteråt']);
    expect(rows[0]).toHaveTextContent(
      /Ledare.*Inget språk.*Ingen skribent.*Ändrad 1 december 2026 kl\. 10:00.*Utkast/,
    );
    // When it is scheduled is a label of its own (US-0613 FR2.3).
    expect(rows[1]).toHaveTextContent(
      /Publiceras 24 december 2026 kl\. 15:00.*Svenska.*Bart Ketling.*Schemalagd/,
    );
    const states = screen.getAllByTestId('article-row-state');
    expect(states[2]).toHaveTextContent('Publicerad');
    expect(states[3]).toHaveTextContent('Publicerad');
    expect(states[3]).not.toHaveTextContent('ändringar');
    // Only the changed one has the label.
    expect(screen.getAllByTestId('article-row-changes')).toHaveLength(1);
    expect(rows[3]).toHaveTextContent('Opublicerade ändringar');
    expect(screen.getByRole('link', { name: 'Ute nu' })).toHaveAttribute(
      'href',
      '/redaktion/artiklar/c',
    );
  });

  it('says who has a text that was accepted before, and leads to it (after BR4.8)', async () => {
    const states = [
      ['unchanged', 'Hos skribenten, inte ändrad'],
      ['working', 'Skribenten arbetar med texten'],
      ['returned', 'Returnerad'],
      ['declined', 'Avböjd'],
      ['waiting', 'Väntar på beslut'],
      ['left', 'Skribenten har inte tillgång'],
    ] as const;
    listEditorialArticles.mockImplementation(() =>
      answered([
        ...states.map(([contributorState]) =>
          makeListItem({ id: contributorState, headline: contributorState, contributorState }),
        ),
        makeListItem({ id: 'own', headline: 'Torgnys egen' }),
      ]),
    );
    renderAsEditor(<ArticleListPage />);
    await screen.findAllByTestId('article-row');
    for (const [state, words] of states) {
      const link = screen.getByRole('link', { name: state });
      expect(link).toHaveAttribute('href', `/redaktion/artiklar/${state}`);
      const row = link.closest<HTMLElement>('[data-testid="article-row"]')!;
      expect(within(row).getByTestId('article-row-held')).toHaveTextContent(words);
    }
    expect(screen.getAllByTestId('article-row-held')).toHaveLength(states.length);
  });

  it('puts the most recently changed first (US-0613 FR2.4)', async () => {
    listEditorialArticles.mockImplementation(() =>
      answered([
        makeListItem({ id: 'o', headline: 'Äldst', changedAt: '2026-11-01T09:00:00Z' }),
        makeListItem({ id: 'n', headline: 'Nyast', changedAt: '2026-12-10T09:00:00Z' }),
        makeListItem({ id: 'm', headline: 'Mitten', changedAt: '2026-12-01T09:00:00Z' }),
      ]),
    );
    renderAsEditor(<ArticleListPage />);
    await screen.findAllByTestId('article-row');
    expect(headlines()).toEqual(['Nyast', 'Mitten', 'Äldst']);
  });

  it('filters by language, format and contributor, combined, in the address (US-0613 FR2.2, FR2.5)', async () => {
    listEditorialArticles.mockImplementation(() =>
      answered([
        makeListItem({ id: '1', headline: 'Svensk ledare' }),
        makeListItem({ id: '2', headline: 'Engelsk ledare', language: 'en' }),
        makeListItem({ id: '3', headline: 'Svensk analys', format: 'analysis' }),
        makeListItem({ id: '4', headline: 'Eriks ledare', contributorName: 'Erik Lund' }),
      ]),
    );
    renderAsEditor(<ArticleListPage />, { path: '/redaktion?lang=sv' });
    await screen.findAllByTestId('article-row');
    expect(headlines()).toEqual(['Svensk ledare', 'Svensk analys', 'Eriks ledare']);
    await userEvent.selectOptions(screen.getByTestId('list-format'), 'editorial');
    expect(headlines()).toEqual(['Svensk ledare', 'Eriks ledare']);
    await userEvent.selectOptions(screen.getByTestId('list-contributor'), 'Erik Lund');
    expect(headlines()).toEqual(['Eriks ledare']);
    // Only the contributors that the list has are offered, in order.
    expect(
      within(screen.getByTestId('list-contributor'))
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Alla skribenter', 'Bart Ketling', 'Erik Lund']);
  });

  it('labels what needs attention, and shows only those when asked (US-0613 FR2.3)', async () => {
    listEditorialArticles.mockImplementation(() =>
      answered([
        makeListItem({ id: 'q', headline: 'Lugnt' }),
        makeListItem({ id: 'w', headline: 'AI-utkastet', writtenWithAi: true }),
        makeListItem({
          id: 'p',
          headline: 'AI och publicerad',
          writtenWithAi: true,
          state: 'published',
        }),
        makeListItem({ id: 'f', headline: 'Flaggad', state: 'published', flagged: true }),
        makeListItem({ id: 'c', headline: 'Ändrad', state: 'published', hasChanges: true }),
      ]),
    );
    renderAsEditor(<ArticleListPage />);
    const rows = await screen.findAllByTestId('article-row');
    expect(rows[1]).toHaveTextContent('AI-utkast, ej granskat');
    // Published: no longer a draft to review, but still marked as written with AI.
    expect(rows[2]).toHaveTextContent('Skriven med hjälp av AI');
    expect(rows[2]).not.toHaveTextContent('ej granskat');
    expect(rows[3]).toHaveTextContent('Analys återkallad');
    expect(rows[4]).toHaveTextContent('Opublicerade ändringar');

    const toggle = screen.getByTestId('list-attention');
    expect(toggle).toHaveTextContent('Behöver åtgärd (3)');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(headlines()).toEqual(['AI-utkastet', 'Flaggad', 'Ändrad']);
  });

  it('offers to clear the filters when nothing matches (US-0613 FR2.6)', async () => {
    renderAsEditor(<ArticleListPage />, { path: '/redaktion?q=finns-inte&lang=en' });
    expect(await screen.findByTestId('list-count')).toHaveTextContent('Inga artiklar stämmer');
    await userEvent.click(screen.getByTestId('list-clear'));
    expect(headlines()).toHaveLength(4);
    expect(screen.getByTestId('list-search')).toHaveValue('');
    expect(screen.queryByTestId('list-clear')).not.toBeInTheDocument();
  });

  it('remembers its search and filters for the way back from an article (US-0613 FR1.4)', async () => {
    renderAsEditor(<ArticleListPage />, { path: '/redaktion?q=ute&status=published' });
    await screen.findAllByTestId('article-row');
    expect(lastListSearch.articles).toBe('?q=ute&status=published');
  });

  it.each([
    ['draft', ['Ett utkast']],
    ['scheduled', ['Snart ute']],
    ['published', ['Ute nu']],
    ['changes', ['Ändrad efteråt']],
  ])('filters by the state "%s" (FR2.3)', async (state, expected) => {
    renderAsEditor(<ArticleListPage />);
    await screen.findAllByTestId('article-row');
    await userEvent.selectOptions(screen.getByLabelText('Läge'), state);
    expect(headlines()).toEqual(expected);
  });

  it('shows archived articles only under "Arkiverade", marked as archived (US-0612 FR2.1)', async () => {
    listEditorialArticles.mockImplementation(() =>
      answered([
        ...ARTICLES,
        makeListItem({ id: 'e', headline: 'Arkiverad förut', archived: true }),
      ]),
    );
    renderAsEditor(<ArticleListPage />);
    await screen.findAllByTestId('article-row');
    expect(headlines()).toEqual(['Ett utkast', 'Snart ute', 'Ute nu', 'Ändrad efteråt']);
    expect(screen.queryByTestId('article-row-archived')).toBeNull();

    await userEvent.selectOptions(screen.getByLabelText('Läge'), 'Arkiverade');
    expect(headlines()).toEqual(['Arkiverad förut']);
    expect(screen.getByTestId('article-row-archived')).toHaveTextContent('Arkiverad');

    // An archived article is a draft to the database, but not among the drafts here.
    await userEvent.selectOptions(screen.getByLabelText('Läge'), 'draft');
    expect(headlines()).toEqual(['Ett utkast']);
  });

  it('searches headlines, and says when nothing matches (FR2.3)', async () => {
    renderAsEditor(<ArticleListPage />);
    await screen.findAllByTestId('article-row');
    await userEvent.type(screen.getByLabelText('Sök i rubriker'), 'UTE');
    expect(headlines()).toEqual(['Snart ute', 'Ute nu']);
    await userEvent.type(screen.getByLabelText('Sök i rubriker'), 'x');
    expect(screen.getByTestId('list-count')).toHaveTextContent('Inga artiklar stämmer');
  });

  it('flags an article that builds on a withdrawn analysis (US-0710 FR6.3)', async () => {
    listEditorialArticles.mockImplementation(() =>
      answered([makeListItem(), makeListItem({ id: 'f', flagged: true })]),
    );
    renderAsEditor(<ArticleListPage />);
    const rows = await screen.findAllByTestId('article-row');
    expect(rows[0]).not.toHaveTextContent('Analys återkallad');
    expect(rows[1]).toHaveTextContent('Analys återkallad');
  });

  it('marks an article that is written with the help of AI, and flags a changed analysis (drafts FR4.3, FR6.1)', async () => {
    listEditorialArticles.mockImplementation(() =>
      answered([makeListItem(), makeListItem({ id: 'w', writtenWithAi: true, flagged: true })]),
    );
    renderAsEditor(<ArticleListPage />);
    const rows = await screen.findAllByTestId('article-row');
    expect(rows[0]).not.toHaveTextContent('AI');
    // A draft that the job wrote, not yet reviewed and published (US-0613 FR2.3).
    expect(screen.getByTestId('article-row-ai')).toHaveTextContent('AI-utkast, ej granskat');
    expect(rows[1]).toContainElement(screen.getByTestId('article-row-ai'));
    expect(rows[1]).toHaveTextContent('Analys ändrad eller återkallad');
  });

  it('shows 50 at a time', async () => {
    const many = Array.from({ length: 60 }, (_, n) =>
      makeListItem({ id: `x${n}`, headline: `Rubrik ${n}` }),
    );
    listEditorialArticles.mockImplementation(() => answered(many));
    renderAsEditor(<ArticleListPage />);
    expect(await screen.findByTestId('list-count')).toHaveTextContent('Visar 50 av 60');
    await userEvent.click(screen.getByTestId('list-more'));
    expect(headlines()).toHaveLength(60);
    expect(screen.queryByTestId('list-more')).not.toBeInTheDocument();
  });

  it('says when the list could not be loaded, and tries again', async () => {
    listEditorialArticles.mockImplementationOnce(() => failed('network'));
    renderAsEditor(<ArticleListPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Artiklarna kunde inte hämtas.');
    await userEvent.click(screen.getByTestId('load-retry'));
    expect(await screen.findAllByTestId('article-row')).toHaveLength(4);
  });
});
