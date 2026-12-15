import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RelatedContent as Related } from '../domain/article';
import type { ResourceHook } from '../resources/useArticle';
import { makeContributor, makeSummary } from '../test/factories';
import { renderWithProviders, stubReducedMotion } from '../test/render';

const useRelated = vi.fn<(slug: string) => ResourceHook<Related>>();

vi.mock('../resources/useArticle', () => ({ useRelated: (slug: string) => useRelated(slug) }));

const { RelatedContent } = await import('./RelatedContent');

const article = { slug: 'europa', topic: 'Energi' };

function ready(data: Partial<Related>) {
  useRelated.mockReturnValue({
    state: 'ready',
    data: { articles: [], contributors: [], ...data },
    reload: vi.fn(),
  });
}

describe('RelatedContent (FR1)', () => {
  beforeEach(() => {
    useRelated.mockReset();
    stubReducedMotion(false);
  });

  it('lists articles in the given order under a neutral heading, with the sponsored label (FR1.1, FR1.5)', () => {
    ready({
      articles: [
        makeSummary({ headline: 'Först' }),
        makeSummary({ headline: 'Sedan', origin: 'sponsored', language: 'en' }),
      ],
    });
    renderWithProviders(<RelatedContent article={article} />);
    const section = screen.getByRole('region', { name: 'Läs vidare' });
    const headings = within(section).getAllByRole('heading', { level: 3 });
    expect(headings.map((heading) => heading.textContent)).toEqual(['Först', 'Sedan']);
    expect(within(section).getAllByText('Sponsrat')).toHaveLength(1);
    expect(section).not.toHaveTextContent(/rekommend/i);
    expect(screen.queryByTestId('related-contributor')).not.toBeInTheDocument();
  });

  it('names the topic above the contributors and links to their profiles (FR1.4)', () => {
    const { slug, name, role, portraitUrl } = makeContributor();
    ready({ contributors: [{ slug, name, role, portraitUrl }] });
    renderWithProviders(<RelatedContent article={article} />);
    const section = screen.getByRole('region', { name: 'Fler som skriver om Energi' });
    const link = within(section).getByRole('link', { name: /Bart Ketling/ });
    expect(link).toHaveAttribute('href', '/skribenter/bart-ketling');
    expect(screen.queryByRole('region', { name: 'Läs vidare' })).not.toBeInTheDocument();
  });

  it('shows nothing at all when nothing is related (FR1.6)', () => {
    ready({});
    renderWithProviders(<RelatedContent article={article} />);
    expect(screen.queryByTestId('related-content')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  describe('in a browser that reports what is near the screen', () => {
    let report: (isIntersecting: boolean) => void;
    const disconnect = vi.fn();

    beforeEach(() => {
      disconnect.mockReset();
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
            report = (isIntersecting) => act(() => callback([{ isIntersecting }]));
          }
          observe = vi.fn();
          disconnect = disconnect;
        },
      );
    });
    afterEach(() => vi.unstubAllGlobals());

    it('asks for nothing until the reader nears the end of the article, and then keeps it (NFR3)', () => {
      ready({ articles: [makeSummary()] });
      renderWithProviders(<RelatedContent article={article} />);
      report(false);
      expect(useRelated).not.toHaveBeenCalled();

      report(true);
      expect(useRelated).toHaveBeenCalledWith('europa');
      expect(screen.getByRole('region', { name: 'Läs vidare' })).toBeInTheDocument();
      expect(disconnect).toHaveBeenCalled();
    });
  });
});
