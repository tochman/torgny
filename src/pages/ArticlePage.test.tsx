import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ResourceHook } from '../resources/useArticle';
import type { Article } from '../domain/article';
import { makeArticle } from '../test/factories';
import { renderWithProviders } from '../test/render';

const useArticle = vi.fn<(slug: string) => ResourceHook<Article>>();

vi.mock('../resources/useArticle', () => ({
  useArticle: (slug: string) => useArticle(slug),
}));

const { ArticlePage } = await import('./ArticlePage');

function renderAt(path: string) {
  return renderWithProviders(<ArticlePage />, { path, route: '/articles/:slug' });
}

describe('ArticlePage', () => {
  beforeEach(() => {
    useArticle.mockReset();
    document.title = 'Torgny';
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
