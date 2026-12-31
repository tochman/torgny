import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
  useHome: () => ({
    state: 'ready',
    data: {
      lead: null,
      bigQuestion: null,
      opposing: null,
      notice: null,
      euMonitor: null,
      contributor: null,
      ad: null,
    },
    reload: vi.fn(),
  }),
  useArticleFeed: () => emptyFeed,
  useFilterOptions: () => ({ state: 'loading', reload: vi.fn() }),
  useContributorSearch: () => ({ state: 'ready', data: [], reload: vi.fn() }),
  useRelated: () => ({ state: 'loading', reload: vi.fn() }),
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
    // jsdom has no scrolling.
    vi.stubGlobal('scrollTo', vi.fn());
  });

  it('renders landmarks, skip link, wordmark and sections, and no coming-soon controls (FR5)', () => {
    renderAt('/');

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Om Torgny');
    expect(screen.getByTestId('skip-link')).toHaveAttribute('href', '#main');
    expect(screen.getByRole('link', { name: 'Torgny, till startsidan' })).toHaveAttribute(
      'href',
      '/',
    );

    const nav = screen.getByRole('navigation', { name: 'Sektioner' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Politik', 'EU', 'Sverige', 'Analys', 'Debatt', 'Idéer', 'Skribenter']);
    expect(document.body).not.toHaveTextContent(/kommer snart|prenumerera|konto/i);
    for (const button of screen.getAllByRole('button')) expect(button).toBeEnabled();
  });

  it('opens search from the header and the menu (FR2.1)', async () => {
    renderAt('/');
    await userEvent.click(within(screen.getByRole('banner')).getByRole('link', { name: 'Sök' }));
    expect(screen.getByTestId('search-page')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('menu-button'));
    await userEvent.click(screen.getByTestId('menu-about'));
    expect(screen.getByTestId('about-page')).toBeInTheDocument();
    expect(screen.getByTestId('menu-button')).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(screen.getByTestId('menu-button'));
    await userEvent.click(screen.getByTestId('menu-search'));
    expect(screen.getByTestId('search-page')).toBeInTheDocument();
  });

  it('opens the reading list from the footer and the menu (US-0106 FR2.1)', async () => {
    renderAt('/');
    await userEvent.click(
      within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Läslista' }),
    );
    expect(screen.getByTestId('reading-list-page')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('home-link'));
    await userEvent.click(screen.getByTestId('menu-button'));
    await userEvent.click(screen.getByTestId('menu-reading-list'));
    expect(screen.getByTestId('reading-list-page')).toBeInTheDocument();
  });

  it('opens the privacy policy from the footer and the menu, in both languages (US-1002 FR2.1)', async () => {
    renderAt('/');
    await userEvent.click(
      within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Integritetspolicy' }),
    );
    // Loaded when it is opened (US-0201, leaving NFR8.9).
    expect(await screen.findByTestId('privacy-page')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('home-link'));
    await userEvent.click(screen.getByTestId('header-language-switch-en'));
    expect(screen.getByTestId('footer-privacy')).toHaveTextContent('Privacy policy');
    await userEvent.click(screen.getByTestId('menu-button'));
    expect(screen.getByTestId('menu-privacy')).toHaveTextContent('Privacy policy');
    await userEvent.click(screen.getByTestId('menu-privacy'));
    expect(screen.getByTestId('privacy-page')).toBeInTheDocument();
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
    ['/sok', 'search-page'],
    ['/laslista', 'reading-list-page'],
    ['/om-torgny', 'about-page'],
    ['/integritetspolicy', 'privacy-page'],
    ['/skribentvillkor', 'terms-page'],
    ['/nagot/annat', 'not-found'],
  ])('routes %s', async (path, testId) => {
    renderAt(path);
    // Some pages are loaded when they are opened.
    expect(await screen.findByTestId(testId)).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  describe('where a page starts', () => {
    const scrollTo = vi.fn();
    const scrollIntoView = vi.fn();

    function BackButton() {
      const navigate = useNavigate();
      return (
        <button type="button" onClick={() => void navigate(-1)}>
          Bakåt
        </button>
      );
    }

    function renderWithBack(path: string) {
      render(
        <LanguageProvider>
          <MemoryRouter initialEntries={[path]}>
            <AppRoutes />
            <BackButton />
          </MemoryRouter>
        </LanguageProvider>,
      );
    }

    beforeEach(() => {
      scrollTo.mockReset();
      scrollIntoView.mockReset();
      vi.stubGlobal('scrollTo', scrollTo);
      Element.prototype.scrollIntoView = scrollIntoView;
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    });

    it('is at the top after a link, but not on back or when only the query string changes', async () => {
      renderWithBack('/eu');
      expect(scrollTo).not.toHaveBeenCalled();
      await userEvent.click(screen.getByTestId('nav-politik'));
      expect(scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0);

      await userEvent.click(screen.getByRole('button', { name: 'Bakåt' }));
      expect(screen.getByTestId('section-page-eu')).toBeInTheDocument();
      expect(scrollTo).toHaveBeenCalledOnce();

      await userEvent.click(screen.getByTestId('header-search'));
      expect(scrollTo).toHaveBeenCalledTimes(2);
      await userEvent.type(screen.getByTestId('search-input'), 'energi{Enter}');
      expect(screen.getByTestId('empty-state')).toBeInTheDocument();
      expect(scrollTo).toHaveBeenCalledTimes(2);
    });

    it('is at the contact section from Kontakt, also on the About page itself (FR3.3, FR4.1)', async () => {
      renderWithBack('/');
      await userEvent.click(screen.getByTestId('footer-contact'));
      const contact = screen.getByTestId('about-contact');
      expect(contact).toHaveFocus();
      expect(scrollIntoView).toHaveBeenCalledOnce();

      // The same address again: the reader has moved on and wants to go back to it.
      screen.getByTestId('footer-contact').focus();
      await userEvent.click(screen.getByTestId('footer-contact'));
      expect(contact).toHaveFocus();
      expect(scrollIntoView).toHaveBeenCalledTimes(2);
      expect(scrollTo).not.toHaveBeenCalled();
    });

    it('is at the contact section for a shared link, and survives a broken one', () => {
      renderWithBack('/om-torgny#kontakt');
      expect(screen.getByTestId('about-contact')).toHaveFocus();
      cleanup();
      renderWithBack('/om-torgny#%E0%A4%A');
      expect(screen.getByTestId('about-page')).toBeInTheDocument();
      expect(scrollIntoView).toHaveBeenCalledOnce();
    });
  });

  it.each(['/', '/eu', '/skribenter', '/sok', '/om-torgny', '/integritetspolicy'])(
    'does not link to the editor tool from %s (editor tool FR1.8)',
    async (path) => {
      renderAt(path);
      if (path === '/integritetspolicy') await screen.findByTestId('privacy-page');
      expect(document.querySelectorAll('a[href]').length).toBeGreaterThan(5);
      // Not the page about the editorial line, /redaktionell-linje.
      const toTool = [...document.querySelectorAll('a[href]')].filter((link) =>
        /\/redaktion(?:[/?#]|$)/.test(link.getAttribute('href') ?? ''),
      );
      expect(toTool).toEqual([]);
    },
  );

  it('mounts with the browser router', () => {
    render(<App />);
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
