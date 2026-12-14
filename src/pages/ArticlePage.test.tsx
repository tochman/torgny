import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ResourceHook } from '../resources/useArticle';
import type { Article } from '../domain/article';
import { makeArticle } from '../test/factories';

const useArticle = vi.fn<(slug: string) => ResourceHook<Article>>();

vi.mock('../resources/useArticle', () => ({
  useArticle: (slug: string) => useArticle(slug),
}));

const { ArticlePage } = await import('./ArticlePage');

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/articles/:slug" element={<ArticlePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ArticlePage', () => {
  beforeEach(() => {
    useArticle.mockReset();
    document.title = 'Torgny';
    document.documentElement.setAttribute('lang', 'sv');
  });

  it('shows a loading status first', () => {
    useArticle.mockReturnValue({ state: 'loading', reload: vi.fn() });
    renderAt('/articles/europa');
    expect(screen.getByRole('status')).toHaveTextContent('Laddar artikeln');
  });

  it('renders the article and sets document title and lang when ready (FR1.4)', () => {
    const article = makeArticle({
      slug: 'liberal-democracy',
      language: 'en',
      headline: 'Liberal democracy',
    });
    useArticle.mockReturnValue({ state: 'ready', data: article, reload: vi.fn() });

    renderAt('/articles/liberal-democracy');

    expect(useArticle).toHaveBeenCalledWith('liberal-democracy');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Liberal democracy');
    expect(document.title).toBe('Liberal democracy – Torgny');
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(document.head.querySelector('meta[property="og:locale"]')).toHaveAttribute(
      'content',
      'en_GB',
    );
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${window.location.origin}/articles/liberal-democracy`,
    );
  });

  it('renders the not-found page for not_found (FR1.6)', () => {
    useArticle.mockReturnValue({ state: 'error', error: 'not_found', reload: vi.fn() });

    renderAt('/articles/finns-inte');

    expect(screen.getByTestId('not-found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Till startsidan' })).toHaveAttribute('href', '/');
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex',
    );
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
