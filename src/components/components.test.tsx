import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FORMATS } from '../domain/article';
import { makeSummary } from '../test/factories';
import { renderWithProviders, stubReducedMotion } from '../test/render';
import type { ArticleFeed } from '../resources/useArticle';
import { ArticleCard } from './ArticleCard';
import { ArticleFeedList } from './ArticleFeedList';
import { ContentLabel } from './ContentLabel';
import { EmptyState } from './EmptyState';
import { FormatFilter } from './FormatFilter';
import { LoadMore } from './LoadMore';
import { Skeleton } from './Skeleton';
import {
  MOTIFS,
  PORTRAIT_MOTIFS,
  motifFor,
  stableHash,
  type MotifName,
} from '../lib/imageTreatment';
import { detectImageStyle } from '../lib/imageStyle';
import { PictureAddress } from './pictureAddress';
import { TreatedImage } from './TreatedImage';

vi.mock('../lib/imageStyle', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/imageStyle')>()),
  detectImageStyle: vi.fn(() => 'photo'),
}));

describe('ContentLabel (FR1.3)', () => {
  it('renders black text on an orange block, never orange text', () => {
    render(<ContentLabel>Analys</ContentLabel>);
    const label = screen.getByTestId('content-label');
    expect(label).toHaveTextContent('Analys');
    expect(label).toHaveClass('bg-accent', 'text-ink', 'uppercase', 'font-extrabold');
    expect(label.className).not.toMatch(/text-accent/);
  });

  it('has an outlined white variant for ads', () => {
    render(<ContentLabel variant="ad">Annons</ContentLabel>);
    expect(screen.getByTestId('content-label')).toHaveClass('border-paper', 'text-paper');
  });
});

describe('TreatedImage (FR3.1–FR3.3)', () => {
  it('reserves its space, keeps the alt text and adds the treatment once the photo is checked', () => {
    render(<TreatedImage src="/images/sample/turbines.webp" alt="Vindkraftverk" ratio="4 / 3" />);
    const wrapper = screen.getByTestId('treated-image');
    expect(wrapper).toHaveStyle({ aspectRatio: '4 / 3' });
    const image = screen.getByRole('img', { name: 'Vindkraftverk' });
    expect(image).toHaveClass('grayscale');
    expect(image).toHaveAttribute('loading', 'lazy');
    // Until the image is loaded and checked: plain monochrome, no shapes.
    expect(wrapper).toHaveAttribute('data-image-style', 'checking');
    expect(wrapper.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
    expect(wrapper.querySelector('.treated-grain')).not.toBeNull();
    expect(wrapper.querySelector('.bg-accent')).toBeNull();
    fireEvent.load(image);
    expect(wrapper).toHaveAttribute('data-image-style', 'photo');
    expect(wrapper.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThanOrEqual(2);
    expect(wrapper.querySelector('.treated-grain')).not.toBeNull();
  });

  it('shows an image already in Torgny style as it is: in colour, with no added motif', () => {
    vi.mocked(detectImageStyle).mockReturnValueOnce('torgny');
    render(<TreatedImage src="/images/sample/pretreated.webp" alt="Porträtt" kind="portrait" />);
    const image = screen.getByRole('img', { name: 'Porträtt' });
    fireEvent.load(image);
    const wrapper = screen.getByTestId('treated-image');
    expect(wrapper).toHaveAttribute('data-image-style', 'torgny');
    expect(image).not.toHaveClass('grayscale');
    expect(wrapper.querySelectorAll('[aria-hidden="true"]')).toHaveLength(0);
    expect(wrapper).not.toHaveAttribute('data-motif');
  });

  it("shows another file for the same address, with the address's own shape (US-0201)", () => {
    const show = (address: string, answer?: { src?: string; message?: string }) => {
      const picture = <TreatedImage src={address} alt="Gatan" />;
      const { unmount } = render(
        answer ? (
          <PictureAddress.Provider value={() => answer}>{picture}</PictureAddress.Provider>
        ) : (
          picture
        ),
      );
      const image = screen.getByRole('img', { name: 'Gatan' });
      const src = image.getAttribute('src');
      fireEvent.load(image);
      const box = screen.getByTestId('treated-image');
      const seen = { src, motif: box.getAttribute('data-motif'), text: box.textContent };
      const remembered = vi.mocked(detectImageStyle).mock.lastCall?.[1];
      unmount();
      return { ...seen, remembered };
    };
    const address = '/bilder/text/picture.jpg';
    const usual = show(address);
    expect(usual.src).toBe(address);
    expect(show(address, { src: 'blob:copy' })).toEqual({ ...usual, src: 'blob:copy' });
    expect(show(address, {}).src).toBeNull();
    expect(show(address, { message: 'Bilden kunde inte hämtas.' })).toMatchObject({
      src: null,
      text: 'Bilden kunde inte hämtas.',
    });
  });

  it('asks another origin for CORS so it can be checked, and retries plainly if refused', () => {
    render(<TreatedImage src="https://images.example.org/photo.jpg" alt="Foto" />);
    const image = screen.getByRole('img', { name: 'Foto' });
    expect(image).toHaveAttribute('crossorigin', 'anonymous');
    fireEvent.error(image);
    expect(image).not.toHaveAttribute('crossorigin');
    render(<TreatedImage src="/images/sample/riksdag.webp" alt="Riksdagen" />);
    expect(screen.getByRole('img', { name: 'Riksdagen' })).not.toHaveAttribute('crossorigin');
  });

  it('offers smaller files when it knows the width, and the picture itself if they fail (NFR3)', () => {
    render(<TreatedImage src="/images/riksdag.webp" alt="Riksdagen" sizes="100vw" />);
    const image = screen.getByRole('img', { name: 'Riksdagen' });
    expect(image.getAttribute('srcset')).toContain('/.netlify/images?');
    expect(image).toHaveAttribute('sizes', '100vw');
    fireEvent.error(image);
    expect(image).not.toHaveAttribute('srcset');
    expect(image).toHaveAttribute('src', '/images/riksdag.webp');
  });

  it('fades the text-side edge into the card when asked', () => {
    render(<TreatedImage src="/a.webp" fadeEdge="left-lg" testId="faded" />);
    expect(screen.getByTestId('faded').className).toMatch(/lg:\[mask-image/);
    expect(screen.getByTestId('faded')).not.toHaveClass('bg-border-soft');
  });

  it('treats an image without alt text as decorative', () => {
    const { container } = render(<TreatedImage src="/x.webp" priority />);
    const image = container.querySelector('img');
    expect(image).toHaveAttribute('alt', '');
    expect(image).toHaveAttribute('loading', 'eager');
    expect(image).toHaveAttribute('fetchpriority', 'high');
  });

  it('picks the orange motif by a stable hash (same image, same motif on every visit)', () => {
    expect(stableHash('/a.webp')).toBe(stableHash('/a.webp'));
    expect(motifFor('/a.webp', 'photo')).toBe(motifFor('/a.webp', 'photo'));
  });

  it('varies the motif between images, sometimes with no orange at all (visual identity)', () => {
    const seen = new Set<MotifName>();
    for (let index = 0; index < 60; index += 1)
      seen.add(motifFor(`/images/photo-${index}.webp`, 'photo'));
    expect(seen.size).toBeGreaterThanOrEqual(6);
    expect(seen.has('none')).toBe(true);
  });

  it('keeps portrait motifs to the lower edge or corners, never over the face', () => {
    for (const name of PORTRAIT_MOTIFS) {
      const clip = MOTIFS[name].clipPath;
      if (!clip) continue;
      // Every point of a portrait shape lies in the lower 40% or within 8% of a side.
      for (const [, x, y] of clip.matchAll(/(\d+)%? (\d+)%?/g)) {
        const nearSide = Number(x) <= 8 || Number(x) >= 92;
        expect(Number(y) >= 40 || nearSide).toBe(true);
      }
    }
    for (let index = 0; index < 40; index += 1) {
      expect(PORTRAIT_MOTIFS).toContain(motifFor(`/portrait-${index}.webp`, 'portrait'));
    }
  });

  it('draws no orange shape when the motif is none, and uses motifKey to vary a repeated photo', () => {
    const noneKey = Array.from({ length: 200 }, (_, index) => `k${index}`).find(
      (key) => motifFor(key, 'photo') === 'none',
    );
    expect(noneKey).toBeDefined();
    const { container } = render(<TreatedImage src="/same.webp" motifKey={noneKey} />);
    fireEvent.load(container.querySelector('img')!);
    expect(container.querySelector('[data-motif="none"]')).not.toBeNull();
    expect(container.querySelectorAll('.bg-accent')).toHaveLength(0);
    expect(MOTIFS.none.clipPath).toBeNull();
  });
});

describe('EmptyState (FR8.4)', () => {
  it('explains and offers its action', async () => {
    const onClick = vi.fn();
    render(
      <EmptyState
        title="Inga notiser"
        text="Visa alla format i stället."
        action={{ label: 'Visa alla', onClick }}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Inga notiser' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Visa alla' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('can link instead', () => {
    render(
      <MemoryRouter>
        <EmptyState title="Tomt" text="Text" action={{ label: 'Visa alla', to: '/' }} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Visa alla' })).toHaveAttribute('href', '/');
  });
});

describe('LoadMore (FR8.3)', () => {
  const props = {
    shown: 9,
    total: 12,
    hasMore: true,
    isLoading: false,
    failed: false,
    onLoadMore: vi.fn(),
  };

  it('shows the button and announces the count', async () => {
    renderWithProviders(<LoadMore {...props} />);
    expect(screen.getByTestId('list-count')).toHaveTextContent('9 av 12 artiklar visas');
    await userEvent.click(screen.getByRole('button', { name: 'Visa fler artiklar' }));
    expect(props.onLoadMore).toHaveBeenCalledOnce();
  });

  it('is busy while loading, offers a retry after a failure and hides when done', () => {
    const { rerender } = renderWithProviders(<LoadMore {...props} isLoading />);
    expect(screen.getByTestId('load-more')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByTestId('load-more')).toHaveTextContent('Hämtar…');

    rerender(<LoadMore {...props} failed />);
    expect(screen.getByRole('alert')).toHaveTextContent('Fler artiklar kunde inte hämtas.');
    expect(screen.getByTestId('load-more')).toHaveTextContent('Försök igen');

    rerender(<LoadMore {...props} shown={12} hasMore={false} />);
    expect(screen.queryByTestId('load-more')).not.toBeInTheDocument();
  });
});

describe('FormatFilter (FR8.2)', () => {
  it('marks exactly one chip pressed and reports the choice', () => {
    const onSelect = vi.fn();
    renderWithProviders(<FormatFilter formats={FORMATS} selected="notice" onSelect={onSelect} />);
    const pressed = screen
      .getAllByRole('button')
      .filter((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed).toHaveLength(1);
    expect(pressed[0]).toHaveTextContent('Notis');
    expect(screen.getByRole('group', { name: 'Filtrera efter format' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Alla' }));
    expect(onSelect).toHaveBeenCalledWith('all');
  });
});

describe('ArticleFeedList (NFR3)', () => {
  const pictures = ['/images/a.webp', '/images/b.webp'];
  const show = () => {
    const feed: ArticleFeed = {
      state: 'ready',
      articles: pictures.map((leadImageUrl, index) => makeSummary({ id: `${index}`, leadImageUrl })),
      total: 2,
      hasMore: false,
      isLoadingMore: false,
      loadMoreFailed: false,
      loadMore: vi.fn(),
      reload: vi.fn(),
    };
    const { container } = renderWithProviders(<ArticleFeedList feed={feed} leadFirst empty={null} />);
    return [...container.querySelectorAll('img')] as [HTMLImageElement, HTMLImageElement];
  };
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('fetches the other pictures when the lead picture is shown', () => {
    const [lead, other] = show();
    expect(lead).toHaveAttribute('src', pictures[0]);
    wait(1_000);
    expect(other).not.toHaveAttribute('src');
    expect(other).not.toHaveAttribute('srcset');
    fireEvent.load(lead);
    wait(100);
    expect(other).toHaveAttribute('src', pictures[1]);
  });

  it('does not wait for a lead picture that fails or never comes', () => {
    const [lead, other] = show();
    fireEvent.error(lead); // the smaller file
    fireEvent.error(lead); // the picture itself
    wait(100);
    expect(other).toHaveAttribute('src', pictures[1]);
    cleanup();
    const [, second] = show();
    wait(3_000);
    expect(second).toHaveAttribute('src', pictures[1]);
  });
});

describe('Skeleton (FR8.5)', () => {
  it('announces loading with placeholder blocks', () => {
    renderWithProviders(<Skeleton count={2} />);
    expect(screen.getByRole('status')).toHaveTextContent('Laddar…');
  });
});

describe('ArticleCard (FR6.5)', () => {
  it('is one link with label, headline, metadata and the article language', () => {
    stubReducedMotion(false);
    const article = makeSummary({
      slug: 'eu-ai',
      language: 'en',
      headline: 'AI rules',
      format: 'eu_monitor',
    });
    renderWithProviders(<ArticleCard article={article} />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/articles/eu-ai');
    expect(link).toHaveAttribute('lang', 'en');
    expect(link).toHaveTextContent('EU-monitor');
    expect(screen.getByRole('heading', { level: 3, name: 'AI rules' })).toBeInTheDocument();
    expect(screen.getByTestId('article-meta')).toHaveTextContent('Bart Ketling');
    expect(screen.getByTestId('article-meta')).toHaveTextContent('8 min');
    expect(screen.getByTestId('article-meta')).toHaveTextContent('Engelska');
    expect(link.className).toMatch(/hover:-translate-y-1\.5/);
  });

  it("lists a contributor's text with name, label and language, as other articles (US-0201 AC5.1.1, AC5.1.2)", () => {
    stubReducedMotion(false);
    renderWithProviders(
      <ArticleCard
        article={makeSummary({ origin: 'contributor', language: 'en', headline: 'The village' })}
      />,
    );
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('lang', 'en');
    expect(screen.getByTestId('origin-label')).toHaveTextContent('Skribent');
    expect(screen.getByTestId('article-meta')).toHaveTextContent('Bart Ketling');
    expect(screen.getByTestId('article-meta')).toHaveTextContent('Engelska');
  });

  it.each([
    ['contributor', 'Skribent', 'outline'],
    ['external_analysis', 'Extern analys', 'outline'],
    ['sponsored', 'Sponsrat', 'sponsored'],
  ] as const)(
    'adds the %s origin to the format label, in the interface language (FR1.2–FR1.4)',
    (origin, text, variant) => {
      stubReducedMotion(false);
      renderWithProviders(<ArticleCard article={makeSummary({ origin, language: 'en' })} />);
      expect(screen.getByTestId('content-label')).toHaveTextContent('Analys');
      const label = screen.getByTestId('origin-label');
      expect(label).toHaveTextContent(text);
      expect(label).toHaveAttribute('data-variant', variant);
      expect(label.closest('[lang]')).toHaveAttribute('lang', 'sv');
    },
  );

  it('names the source of an external analysis where the author stands (review FR4.5, FR5.5)', () => {
    stubReducedMotion(false);
    const article = makeSummary({
      origin: 'external_analysis',
      contributor: undefined,
      sourceName: 'Riksdagsmonitor',
    });
    renderWithProviders(<ArticleCard article={article} />);
    expect(screen.getByTestId('article-meta')).toHaveTextContent('Riksdagsmonitor');
    expect(screen.getByTestId('origin-label')).toHaveTextContent('Extern analys');
  });

  it('leaves out the labels of an editorial article in an unknown format (FR1.2, FR2.2)', () => {
    stubReducedMotion(false);
    renderWithProviders(
      <ArticleCard article={makeSummary({ origin: 'editorial', format: undefined })} />,
    );
    expect(screen.queryByTestId('article-labels')).not.toBeInTheDocument();
    expect(screen.getByTestId('article-card-headline')).toBeInTheDocument();
  });

  it('links to the other language beside the card, not inside its link (translations FR4.2)', () => {
    stubReducedMotion(false);
    const otherLanguage = { slug: 'the-heat', language: 'en' } as const;
    renderWithProviders(
      <ArticleCard article={makeSummary({ headline: 'Värmen', otherLanguage })} />,
    );
    const link = screen.getByRole('link', { name: /^Read the article in English\s*: Värmen$/ });
    expect(link).toHaveAttribute('href', '/articles/the-heat');
    expect(link).toHaveAttribute('lang', 'en');
    expect(link).toHaveAttribute('hreflang', 'en');
    expect(screen.getByTestId('article-card')).not.toContainElement(link);
  });

  it('does not lift under reduced motion (FR10.3)', () => {
    stubReducedMotion(true);
    renderWithProviders(<ArticleCard article={makeSummary()} />);
    expect(screen.getByRole('link').className).not.toMatch(/translate/);
  });
});
