import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeListItem } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';

const listEditorialArticles = vi.hoisted(() => vi.fn());
vi.mock('../resources/editorialResource', () => ({ listEditorialArticles }));
const { ArticleListPage } = await import('./ArticleListPage');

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

  it('shows headline, author, language, state and the last change, in the given order (FR2.1, FR2.2)', async () => {
    renderAsEditor(<ArticleListPage />);
    const rows = await screen.findAllByTestId('article-row');
    expect(headlines()).toEqual(['Ett utkast', 'Snart ute', 'Ute nu', 'Ändrad efteråt']);
    expect(rows[0]).toHaveTextContent(
      /Utkast.*Ingen skribent.*Inget språk.*Ändrad 1 december 2026 kl\. 10:00/,
    );
    expect(rows[1]).toHaveTextContent(
      /Schemalagd till 24 december 2026 kl\. 15:00.*Bart Ketling.*Svenska/,
    );
    expect(rows[2]).toHaveTextContent('Publicerad');
    expect(rows[3]).toHaveTextContent('Publicerad, med ändringar');
    expect(screen.getByRole('link', { name: 'Ute nu' })).toHaveAttribute(
      'href',
      '/redaktion/artiklar/c',
    );
    expect(screen.getByTestId('new-article')).toHaveAttribute('href', '/redaktion/artiklar/ny');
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
    expect(rows[0]).not.toHaveTextContent('med hjälp av AI');
    expect(rows[1]).toHaveTextContent('Skriven med hjälp av AI');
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
