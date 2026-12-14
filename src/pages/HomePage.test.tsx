import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArticleSummary } from '../domain/article';
import type { ResourceHook } from '../resources/useArticle';

const useArticleList = vi.fn<() => ResourceHook<ArticleSummary[]>>();

vi.mock('../resources/useArticle', () => ({
  useArticleList: () => useArticleList(),
}));

const { HomePage } = await import('./HomePage');

function renderHome() {
  return render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
}

describe('HomePage', () => {
  beforeEach(() => useArticleList.mockReset());

  it('lists published articles with links to /articles/<slug> (FR1.1)', () => {
    useArticleList.mockReturnValue({
      state: 'ready',
      reload: vi.fn(),
      data: [
        {
          slug: 'europa-behover-en-gemensam-energipolitik',
          language: 'sv',
          headline: 'Europa behöver en gemensam energipolitik',
          standfirst: 'Ingress',
          publishedAt: '2026-12-01T07:00:00Z',
        },
        {
          slug: 'liberal-democracy-needs-better-arguments',
          language: 'en',
          headline: 'Liberal democracy needs better arguments',
          publishedAt: '2026-12-05T08:30:00Z',
        },
      ],
    });

    renderHome();

    const links = screen.getAllByTestId('article-list-link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/articles/europa-behover-en-gemensam-energipolitik',
      '/articles/liberal-democracy-needs-better-arguments',
    ]);
    expect(links[1]?.closest('li')).toHaveAttribute('lang', 'en');
  });

  it('shows an empty-state message when nothing is published', () => {
    useArticleList.mockReturnValue({ state: 'ready', data: [], reload: vi.fn() });
    renderHome();
    expect(screen.getByText('Inga publicerade artiklar ännu.')).toBeInTheDocument();
  });

  it('shows loading and error states', () => {
    useArticleList.mockReturnValue({ state: 'loading', reload: vi.fn() });
    const { unmount } = renderHome();
    expect(screen.getByRole('status')).toBeInTheDocument();
    unmount();

    useArticleList.mockReturnValue({ state: 'error', error: 'network', reload: vi.fn() });
    renderHome();
    expect(screen.getByRole('alert')).toHaveTextContent('Artiklarna kunde inte hämtas.');
  });
});
