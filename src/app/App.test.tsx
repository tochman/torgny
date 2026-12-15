import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../i18n/LanguageProvider';

const emptyFeed = {
  state: 'ready',
  articles: [],
  total: 0,
  hasMore: false,
  isLoadingMore: false,
  loadMoreFailed: false,
  loadMore: vi.fn(),
  reload: vi.fn(),
};

vi.mock('../resources/useArticle', () => ({
  useArticle: () => ({ state: 'error', error: 'not_found', reload: vi.fn() }),
  useContributor: () => ({ state: 'error', error: 'not_found', reload: vi.fn() }),
  useContributors: () => ({ state: 'ready', data: [], reload: vi.fn() }),
  useHome: () => ({
    state: 'ready',
    data: { lead: null, bigQuestion: null, opposing: null, notice: null, euMonitor: null, contributor: null, ad: null },
    reload: vi.fn(),
  }),
  useArticleFeed: () => emptyFeed,
  useFilterOptions: () => ({ state: 'loading', reload: vi.fn() }),
}));

const { App, AppRoutes } = await import('./App');

function renderAt(path: string) {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </LanguageProvider>,
  );
}

describe('App routes and site shell (FR4)', () => {
  beforeEach(() => {
    document.title = 'Torgny';
  });

  it('renders landmarks, skip link, wordmark, sections and coming-soon controls', () => {
    renderAt('/');

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Om Torgny');
    expect(screen.getByTestId('skip-link')).toHaveAttribute('href', '#main');
    expect(screen.getByRole('link', { name: 'Torgny, till startsidan' })).toHaveAttribute('href', '/');

    const nav = screen.getByRole('navigation', { name: 'Sektioner' });
    expect(within(nav).getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Politik',
      'EU',
      'Sverige',
      'Analys',
      'Debatt',
      'Idéer',
      'Skribenter',
    ]);
    expect(screen.getByRole('button', { name: 'Prenumerera, kommer snart' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Sök, kommer snart' })).toBeDisabled();
  });

  it('marks the current section (FR4.1)', () => {
    renderAt('/eu');
    expect(screen.getByTestId('nav-eu')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('nav-politik')).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('EU');
  });

  it('switches the interface language from the header (FR5.1)', async () => {
    renderAt('/');
    await userEvent.click(screen.getByTestId('header-language-switch-en'));
    expect(screen.getByTestId('nav-politik')).toHaveTextContent('Politics');
    expect(screen.getByTestId('header-language-switch-en')).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    await userEvent.click(screen.getByTestId('footer-language-switch'));
    expect(screen.getByTestId('nav-politik')).toHaveTextContent('Politik');
  });

  it('opens and closes the menu, returning focus to the menu button (FR4.2, FR4.3)', async () => {
    renderAt('/');
    const button = screen.getByTestId('menu-button');
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('menu-nav-politik')).toHaveFocus();
    expect(screen.getByTestId('menu-language-switch')).toHaveTextContent('SvenskaEnglish');

    await userEvent.keyboard('{Escape}');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();

    await userEvent.click(button);
    await userEvent.click(screen.getByTestId('menu-close'));
    expect(button).toHaveFocus();
  });

  it('keeps Tab inside the open menu', async () => {
    renderAt('/');
    await userEvent.click(screen.getByTestId('menu-button'));
    const menu = screen.getByTestId('site-menu');
    const focusable = [...menu.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
    focusable[focusable.length - 1]?.focus();
    await userEvent.tab();
    expect(focusable[0]).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(focusable[focusable.length - 1]).toHaveFocus();
  });

  it.each([
    ['/articles/finns-inte', 'not-found'],
    ['/skribenter/finns-inte', 'not-found'],
    ['/skribenter', 'contributors-page'],
    ['/ideer', 'section-page-ideer'],
    ['/sverige', 'section-page-sverige'],
    ['/nagot/annat', 'not-found'],
  ])('routes %s', (path, testId) => {
    renderAt(path);
    expect(screen.getByTestId(testId)).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('mounts with the browser router', () => {
    render(<App />);
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
