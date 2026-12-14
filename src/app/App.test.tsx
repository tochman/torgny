import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../resources/useArticle', () => ({
  useArticle: () => ({ state: 'error', error: 'not_found', reload: vi.fn() }),
  useArticleList: () => ({ state: 'ready', data: [], reload: vi.fn() }),
}));

const { App, AppRoutes } = await import('./App');

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('App routes and layout', () => {
  beforeEach(() => {
    document.title = 'Torgny';
  });

  it('renders the layout landmarks, skip link and home page at /', () => {
    renderAt('/');

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    expect(screen.getByTestId('skip-link')).toHaveAttribute('href', '#main');
    expect(screen.getByRole('link', { name: 'Torgny – till startsidan' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Senaste artiklarna');
  });

  it('routes /articles/:slug to the article page', () => {
    renderAt('/articles/finns-inte');
    // The mocked resource answers not_found, which the article page renders as not found.
    expect(screen.getByTestId('not-found')).toBeInTheDocument();
  });

  it('renders the not-found page for unknown routes (FR1.6)', () => {
    renderAt('/nagot/annat');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sidan hittades inte');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('mounts with the browser router', () => {
    render(<App />);
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
