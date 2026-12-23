import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ContentOrigin, HomeSlots } from '../domain/article';
import type { ResourceHook } from '../resources/useArticle';
import { makeContributor, makeHomeSlots } from '../test/factories';
import { renderWithProviders, stubReducedMotion } from '../test/render';

const useHome = vi.fn<() => ResourceHook<HomeSlots>>();

vi.mock('../resources/useArticle', () => ({
  useHome: () => useHome(),
}));

const { HomePage } = await import('./HomePage');

const EMPTY: HomeSlots = {
  lead: null,
  editorial: null,
  bigQuestion: null,
  opposing: null,
  notice: null,
  euMonitor: null,
  contributor: null,
  ad: null,
};

describe('HomePage (FR6)', () => {
  beforeEach(() => {
    useHome.mockReset();
    stubReducedMotion(false);
  });

  it('fills every module from its slot and makes the lead headline the h1', () => {
    useHome.mockReturnValue({ state: 'ready', data: makeHomeSlots(), reload: vi.fn() });
    renderWithProviders(<HomePage />);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Europas energipolitik kräver nya prioriteringar');
    expect(screen.getByTestId('lead-story')).toHaveAttribute('href', '/articles/lead');
    expect(screen.getByTestId('lead-story')).toHaveTextContent('8 min läsning');
    expect(screen.getByTestId('big-question-card')).toHaveAttribute('href', '/articles/big-question');
    expect(screen.getByTestId('editorial-card')).toHaveAttribute('href', '/articles/ledare');
    expect(screen.getByTestId('editorial-card')).toHaveTextContent('Europas frihet kräver gemensamt ansvar');
    expect(screen.getByTestId('editorial-card')).toHaveTextContent('Ledare');

    const opposing = screen.getByTestId('opposing-views-card');
    expect(within(opposing).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/articles/ja',
      '/articles/nej',
    ]);
    expect(opposing).toHaveTextContent('Av Erik Lund');
    expect(opposing).toHaveTextContent('Av Sofia Nilsson');

    expect(screen.getByTestId('notice-card')).toHaveAttribute('href', '/articles/notis');
    expect(screen.getByTestId('eu-monitor-card')).toHaveAttribute('href', '/articles/monitor');

    const contributor = screen.getByTestId('contributor-card');
    expect(within(contributor).getByTestId('contributor-card-link')).toHaveAttribute('href', '/skribenter/bart-ketling');
    expect(contributor).toHaveTextContent('3 artiklar');
    expect(within(contributor).queryByText(/följ/i)).not.toBeInTheDocument();

    const ad = screen.getByRole('complementary', { name: 'Annons' });
    expect(ad).toHaveTextContent('Nordic Energy Group');
    expect(within(ad).getByRole('link')).toHaveAttribute('rel', 'sponsored noopener noreferrer');
  });

  it('shows the origin on every card that is not editorial (FR1.2)', () => {
    const slots = makeHomeSlots();
    const from = <T extends { origin: ContentOrigin } | null>(article: T, origin: ContentOrigin): T =>
      article && { ...article, origin };
    useHome.mockReturnValue({
      state: 'ready',
      data: {
        ...slots,
        lead: from(slots.lead, 'external_analysis'),
        bigQuestion: from(slots.bigQuestion, 'sponsored'),
        notice: from(slots.notice, 'contributor'),
        euMonitor: from(slots.euMonitor, 'editorial'),
        opposing: slots.opposing && {
          first: from(slots.opposing.first, 'sponsored'),
          second: from(slots.opposing.second, 'contributor'),
        },
      },
      reload: vi.fn(),
    });
    renderWithProviders(<HomePage />);

    const origin = (card: string) => within(screen.getByTestId(card)).queryByTestId('origin-label')?.textContent;
    expect(origin('lead-story')).toBe('Extern analys');
    expect(origin('big-question-card')).toBe('Sponsrat');
    expect(origin('notice-card')).toBe('Skribent');
    expect(origin('eu-monitor-card')).toBeUndefined();
    expect(origin('opposing-first')).toBe('Sponsrat');
    expect(screen.getByTestId('opposing-second')).toHaveTextContent('Av Sofia Nilsson · Skribent');
  });

  it('names the language only of what is not in the reader’s (US-0104 FR3.3)', () => {
    const slots = makeHomeSlots();
    const english = <T extends object | null>(article: T): T => article && { ...article, language: 'en' };
    useHome.mockReturnValue({
      state: 'ready',
      data: {
        ...slots,
        lead: english(slots.lead),
        bigQuestion: english(slots.bigQuestion),
        notice: english(slots.notice),
        opposing: slots.opposing && { ...slots.opposing, second: english(slots.opposing.second) },
      },
      reload: vi.fn(),
    });
    renderWithProviders(<HomePage />);

    const label = (card: string) => within(screen.getByTestId(card)).queryByTestId('language-label');
    for (const card of ['lead-story', 'big-question-card', 'notice-card']) {
      expect(label(card)).toHaveTextContent('Engelska');
      expect(label(card)?.closest('[lang]')).toHaveAttribute('lang', 'sv');
    }
    expect(label('eu-monitor-card')).toBeNull();
    expect(screen.getByTestId('opposing-first')).not.toHaveTextContent('Engelska');
    expect(screen.getByTestId('opposing-second')).toHaveTextContent('Av Sofia Nilsson · Skribent · Engelska');
  });

  it('leaves out empty slots and still has one h1 (FR6.3)', () => {
    useHome.mockReturnValue({
      state: 'ready',
      data: { ...EMPTY, notice: makeHomeSlots().notice, contributor: makeContributor({ articleCount: 1 }) },
      reload: vi.fn(),
    });
    renderWithProviders(<HomePage />);

    expect(screen.queryByTestId('lead-story')).not.toBeInTheDocument();
    expect(screen.queryByTestId('big-question-card')).not.toBeInTheDocument();
    expect(screen.queryByTestId('opposing-views-card')).not.toBeInTheDocument();
    expect(screen.queryByTestId('editorial-card')).not.toBeInTheDocument();
    expect(screen.queryByTestId('ad-card')).not.toBeInTheDocument();
    expect(screen.getByTestId('notice-card')).toBeInTheDocument();
    expect(screen.getByTestId('contributor-card')).toHaveTextContent('1 artikel');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('shows a message when nothing is published', () => {
    useHome.mockReturnValue({ state: 'ready', data: EMPTY, reload: vi.fn() });
    renderWithProviders(<HomePage />);
    expect(screen.getByText('Inga publicerade artiklar ännu.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('shows a skeleton while loading and a retry on error (NFR7)', async () => {
    useHome.mockReturnValue({ state: 'loading', reload: vi.fn() });
    const { unmount } = renderWithProviders(<HomePage />);
    expect(screen.getByRole('status')).toHaveTextContent('Laddar…');
    unmount();

    const reload = vi.fn();
    useHome.mockReturnValue({ state: 'error', error: 'network', reload });
    renderWithProviders(<HomePage />);
    expect(screen.getByRole('alert')).toHaveTextContent('Startsidan kunde inte hämtas.');
    await userEvent.click(screen.getByTestId('retry-button'));
    expect(reload).toHaveBeenCalledOnce();
  });

  it('shows the lead headline whole under reduced motion (FR10.3)', () => {
    stubReducedMotion(true);
    useHome.mockReturnValue({ state: 'ready', data: makeHomeSlots(), reload: vi.fn() });
    renderWithProviders(<HomePage />);
    const spans = screen.getByTestId('lead-headline').querySelectorAll('span');
    expect(spans).toHaveLength(1);
    expect(spans[0]?.className).toBe('');
  });
});
