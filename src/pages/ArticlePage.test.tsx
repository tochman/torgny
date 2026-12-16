import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ResourceHook } from '../resources/useArticle';
import type { Article, RelatedContent } from '../domain/article';
import { makeArticle, makeExternalArticle, makeSummary } from '../test/factories';
import { renderWithProviders } from '../test/render';

const useArticle = vi.fn<(slug: string) => ResourceHook<Article>>();
const useRelated = vi.fn<(slug: string) => ResourceHook<RelatedContent>>();

vi.mock('../resources/useArticle', () => ({
  useArticle: (slug: string) => useArticle(slug),
  useRelated: (slug: string) => useRelated(slug),
}));

const { ArticlePage } = await import('./ArticlePage');

function renderAt(path: string) {
  return renderWithProviders(<ArticlePage />, { path, route: '/articles/:slug' });
}

describe('ArticlePage', () => {
  beforeEach(() => {
    useArticle.mockReset();
    useRelated.mockReset();
    useRelated.mockReturnValue({ state: 'loading', reload: vi.fn() });
    document.title = 'Torgny';
  });

  it('shows related content after the article, outside its language (FR1.1, NFR1)', () => {
    const article = makeArticle({ slug: 'europa', language: 'en' });
    useArticle.mockReturnValue({ state: 'ready', data: article, reload: vi.fn() });
    useRelated.mockReturnValue({
      state: 'ready',
      data: { articles: [makeSummary()], contributors: [] },
      reload: vi.fn(),
    });
    renderAt('/articles/europa');
    expect(useRelated).toHaveBeenCalledWith('europa');
    const heading = screen.getByRole('heading', { level: 2, name: 'Läs vidare' });
    const element = screen.getByTestId('article');
    expect(element).not.toContainElement(heading);
    expect(element.compareDocumentPosition(heading)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it.each([
    { state: 'loading', reload: vi.fn() },
    { state: 'error', error: 'network', reload: vi.fn() },
  ] as ResourceHook<RelatedContent>[])('shows the article when related content is $state (FR1.6)', (related) => {
    useArticle.mockReturnValue({ state: 'ready', data: makeArticle(), reload: vi.fn() });
    useRelated.mockReturnValue(related);
    renderAt('/articles/europa');
    expect(screen.getByTestId('article')).toBeInTheDocument();
    expect(screen.queryByTestId('related-content')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('describes an external analysis by its words when it has no summary (review FR4.4)', () => {
    const article = makeExternalArticle({
      standfirst: undefined,
      body: '# Titel\nFörsta **meningen**.\n\n| a | b |\n|---|---|',
    });
    useArticle.mockReturnValue({ state: 'ready', data: article, reload: vi.fn() });
    renderAt('/articles/europa');
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      'Första meningen.',
    );
  });

  it('shows a loading status first', () => {
    useArticle.mockReturnValue({ state: 'loading', reload: vi.fn() });
    renderAt('/articles/europa');
    expect(screen.getByTestId('status-loading')).toHaveTextContent('Laddar artikeln');
  });

  it('renders the article and its metadata; <html lang> stays the interface language (FR7, FR5.3)', () => {
    const article = makeArticle({ slug: 'liberal-democracy', language: 'en', headline: 'Liberal democracy' });
    useArticle.mockReturnValue({ state: 'ready', data: article, reload: vi.fn() });

    renderAt('/articles/liberal-democracy');

    expect(useArticle).toHaveBeenCalledWith('liberal-democracy');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Liberal democracy');
    expect(screen.getByTestId('article')).toHaveAttribute('lang', 'en');
    expect(document.title).toBe('Liberal democracy – Torgny');
    expect(document.documentElement).toHaveAttribute('lang', 'sv');
    expect(document.head.querySelector('meta[property="og:locale"]')).toHaveAttribute('content', 'en_GB');
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${window.location.origin}/articles/liberal-democracy`,
    );
    expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      'Klimatmål, konkurrenskraft och försörjningstrygghet måste gå hand i hand.',
    );
  });

  it('describes an article without standfirst from its body, shortened', () => {
    const article = makeArticle({ standfirst: undefined, body: 'Ord '.repeat(100) });
    useArticle.mockReturnValue({ state: 'ready', data: article, reload: vi.fn() });
    renderAt('/articles/x');
    const content = document.head.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
    expect(content.length).toBeLessThanOrEqual(160);
    expect(content.endsWith('…')).toBe(true);
  });

  it('describes it without the marks in the text (editor tool FR4.2)', () => {
    const article = makeArticle({ standfirst: undefined, body: '**Fet** och [länk](/eu).' });
    useArticle.mockReturnValue({ state: 'ready', data: article, reload: vi.fn() });
    renderAt('/articles/x');
    expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute('content', 'Fet och länk.');
  });

  it('has the label in the shared title, but not in the browser tab (US-0111 FR2.2)', () => {
    const article = makeArticle({ origin: 'sponsored', language: 'en', headline: 'Green steel' });
    useArticle.mockReturnValue({ state: 'ready', data: article, reload: vi.fn() });
    renderAt('/articles/x');
    expect(document.title).toBe('Green steel – Torgny');
    expect(document.head.querySelector('meta[property="og:title"]')).toHaveAttribute(
      'content',
      'Sponsored: Green steel',
    );
  });

  it('renders the not-found page for not_found (FR7.6)', () => {
    useArticle.mockReturnValue({ state: 'error', error: 'not_found', reload: vi.fn() });
    renderAt('/articles/finns-inte');
    expect(screen.getByTestId('not-found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Till startsidan' })).toHaveAttribute('href', '/');
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });

  it('renders an alert with a retry button for a network error (NFR7)', async () => {
    const reload = vi.fn();
    useArticle.mockReturnValue({ state: 'error', error: 'network', reload });
    renderAt('/articles/europa');
    expect(screen.getByRole('alert')).toHaveTextContent('Artikeln kunde inte visas');
    await userEvent.click(screen.getByTestId('retry-button'));
    expect(reload).toHaveBeenCalledOnce();
  });
});
