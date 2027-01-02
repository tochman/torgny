import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveStatisticsChoice } from '../lib/statisticsChoice';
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

const getClaps = vi.fn<(article: string) => Promise<number | undefined>>();
vi.mock('../resources/clapsResource', () => ({
  getClaps: (article: string) => getClaps(article),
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
    // No answer: the article is shown without waiting for it.
    getClaps.mockReset().mockReturnValue(new Promise(() => undefined));
    document.title = 'Torgny';
  });

  it('has the claps right after every article, outside its language (US-0311 FR2.1)', async () => {
    const article = makeArticle({ language: 'en' });
    useArticle.mockReturnValue({ state: 'ready', data: article, reload: vi.fn() });
    getClaps.mockResolvedValue(128);
    renderAt('/articles/europa');
    const claps = await screen.findByTestId('claps');
    expect(getClaps).toHaveBeenCalledExactlyOnceWith(article.id);
    expect(screen.getByTestId('article')).not.toContainElement(claps);
    expect(claps.compareDocumentPosition(screen.getByTestId('save-article'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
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

  it('has a way to report an error on every article, in the language of the site (corrections FR1.1)', () => {
    const article = makeArticle({ slug: 'europa', headline: 'Europe', language: 'en' });
    useArticle.mockReturnValue({ state: 'ready', data: article, reload: vi.fn() });
    renderAt('/articles/europa');
    const link = screen.getByRole('link', { name: 'Anmäl felet till redaktionen' });
    expect(new URL((link as HTMLAnchorElement).href).searchParams.get('subject')).toBe('Fel i artikeln: Europe');
    expect(screen.getByTestId('article')).not.toContainElement(link);
  });

  it('can be saved on every article, outside its language (US-0106 FR1.1)', () => {
    useArticle.mockReturnValue({ state: 'ready', data: makeArticle({ language: 'en' }), reload: vi.fn() });
    renderAt('/articles/europa');
    const button = screen.getByRole('button', { name: /^Spara artikeln/ });
    expect(screen.getByTestId('article')).not.toContainElement(button);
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
      'By Bart Ketling. Klimatmål, konkurrenskraft och försörjningstrygghet måste gå hand i hand.',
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
    expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute('content', 'Av Bart Ketling. Fet och länk.');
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

  it('tells search engines about both languages, and stays on the article that was asked for (translations FR3.4, FR3.6)', () => {
    // The interface is in Swedish and there is a Swedish version, but the reader opened the English one.
    const other = { slug: 'varmen', headline: 'Värmen', language: 'sv' } as const;
    const article = makeArticle({ slug: 'the-heat', language: 'en', headline: 'The heat', translation: { isTranslation: true, mark: 'machine', other } });
    useArticle.mockReturnValue({ state: 'ready', data: article, reload: vi.fn() });
    const { unmount } = renderAt('/articles/the-heat');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('The heat');
    expect(useArticle).not.toHaveBeenCalledWith('varmen');
    const alternate = (language: string) =>
      document.head.querySelector(`link[rel="alternate"][hreflang="${language}"]`)?.getAttribute('href');
    expect(alternate('en')).toBe(`${window.location.origin}/articles/the-heat`);
    expect(alternate('sv')).toBe(`${window.location.origin}/articles/varmen`);
    unmount();
    expect(document.head.querySelector('link[rel="alternate"]')).toBeNull();
  });

  describe('the end of the text (US-1014 FR3.2)', () => {
    /** What is told when an element comes into view. Related content and claps look at their own. */
    const watched = new Map<Element, (entries: { isIntersecting: boolean }[]) => void>();
    const ends = () =>
      (window.dataLayer ?? []).filter((entry) => (entry as IArguments)[1] === 'read_to_end');

    beforeEach(() => {
      vi.stubEnv('VITE_GA_MEASUREMENT_ID', 'G-TEST');
      watched.clear();
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          constructor(private tell: (entries: { isIntersecting: boolean }[]) => void) {}
          observe(element: Element) {
            watched.set(element, this.tell);
          }
          disconnect() {}
        },
      );
      useArticle.mockReturnValue({
        state: 'ready',
        data: makeArticle({ slug: 'slutet' }),
        reload: vi.fn(),
      });
    });
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
      delete window.dataLayer;
    });

    it('is right after the text, and is counted once when the reader comes there', () => {
      saveStatisticsChoice('yes');
      renderAt('/articles/slutet');
      const end = screen.getByTestId('text-end');
      expect(screen.getByTestId('article-body').nextElementSibling).toBe(end);
      const tell = watched.get(end);
      tell?.([{ isIntersecting: false }]);
      expect(ends()).toHaveLength(0);
      tell?.([{ isIntersecting: true }]);
      tell?.([{ isIntersecting: true }]);
      expect(ends()).toHaveLength(1);
    });

    it('is not watched without a yes, and not counted in a browser that cannot watch', () => {
      renderAt('/articles/slutet');
      expect(watched.has(screen.getByTestId('text-end'))).toBe(false);
      vi.stubGlobal('IntersectionObserver', undefined);
      act(() => saveStatisticsChoice('yes'));
      expect(screen.getByTestId('article')).toBeInTheDocument();
      expect(ends()).toHaveLength(0);
    });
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
