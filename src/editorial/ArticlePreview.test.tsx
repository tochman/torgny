import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  makeContent,
  makeCorrection,
  makeEditorialContributor,
  makeListItem,
} from '../test/editorialFactories';
import { makeAnalysisProvenance } from '../test/factories';
import { renderWithProviders } from '../test/render';
import { ArticlePreview, type ArticlePreviewProps } from './ArticlePreview';
import { EMPTY_CONTENT } from './model';

const show = (props: Partial<ArticlePreviewProps>) =>
  renderWithProviders(
    <ArticlePreview
      content={makeContent()}
      contributors={[makeEditorialContributor()]}
      articles={[]}
      onBack={vi.fn()}
      {...props}
    />,
  );

describe('the preview (FR6)', () => {
  const open = vi.fn();
  beforeEach(() => {
    open.mockReset();
    vi.stubGlobal('open', open);
    vi.stubGlobal('scrollTo', vi.fn());
  });
  afterEach(() => vi.unstubAllGlobals());

  it('shows the text as on the article page, clearly marked (FR6.1, FR6.2)', () => {
    show({
      content: makeContent({
        body: 'Ett **fett** ord.',
        format: 'opposing_view',
        pairedArticleId: 'p-1',
        leadImageUrl: '/a.webp',
        leadImageAlt: 'En bild',
      }),
      articles: [makeListItem({ id: 'p-1', slug: 'andra', headline: 'Den andra' })],
      publishedAt: '2026-12-24T14:00:00Z',
    });
    expect(screen.getByTestId('preview-banner')).toHaveTextContent('Förhandsgranskning');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('En rubrik');
    expect(screen.getByTestId('article-body').querySelector('strong')).toHaveTextContent('fett');
    expect(screen.getByTestId('article-contributor-link')).toHaveTextContent('Bart Ketling');
    expect(screen.getByTestId('article-date')).toHaveTextContent('24 december 2026');
    expect(screen.getByTestId('article-pair-link')).toHaveAttribute('href', '/articles/andra');
    expect(screen.getByRole('img', { name: 'En bild' })).toBeInTheDocument();
  });

  it('shows a contributor’s name without a link, when only that is known (US2.4)', () => {
    show({
      content: makeContent({ origin: 'contributor', contributorId: '' }),
      contributors: undefined,
      writer: { name: 'Nils Prov' },
    });
    expect(screen.getByText('Nils Prov')).toBeInTheDocument();
    expect(screen.queryByTestId('article-contributor-link')).not.toBeInTheDocument();
  });

  it('shows the sources as readers will see them (review FR5, FR6.1)', () => {
    show({
      content: makeContent({ origin: 'external_analysis', contributorId: '' }),
      provenance: { analysis: makeAnalysisProvenance() },
    });
    expect(screen.getByTestId('analysis-statement')).toHaveTextContent('Riksdagsmonitor');
    expect(screen.getByTestId('analysis-sources')).toBeInTheDocument();
  });

  it('leaves out everything that is missing, or that the site cannot show (FR6.1)', () => {
    show({
      content: { ...EMPTY_CONTENT, leadImageUrl: 'http://example.org/a.jpg' },
      contributors: [],
    });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('(Rubrik saknas)');
    for (const part of [
      'article-lead-image',
      'article-contributor-link',
      'article-date',
      'author-box',
    ]) {
      expect(screen.queryByTestId(part)).not.toBeInTheDocument();
    }
  });

  it('opens links in a new tab, so that the text is not lost', async () => {
    show({ content: makeContent({ body: '[EU](/eu)' }) });
    await userEvent.click(screen.getByRole('link', { name: 'EU' }));
    expect(open).toHaveBeenCalledWith(
      `${window.location.origin}/eu`,
      '_blank',
      'noopener,noreferrer',
    );
  });

  it('shows when it was first published and last updated, as readers see it (updates FR4.3)', () => {
    show({
      publishedAt: '2026-12-01T08:00:00Z',
      dates: { firstPublishedAt: '2026-11-20T08:00:00Z', changedAt: '2026-12-08T08:00:00Z' },
    });
    expect(screen.getByTestId('article-date')).toHaveTextContent('1 december 2026');
    expect(screen.getByTestId('article-first-published')).toHaveTextContent(
      'Först publicerad 20 november 2026',
    );
    expect(screen.getByTestId('article-updated')).toHaveTextContent('Uppdaterad 8 december 2026');
  });

  it('shows the corrections, and goes to them on the same page (corrections FR4.6)', async () => {
    show({ corrections: [makeCorrection()], publishedAt: '2026-12-01T08:00:00Z' });
    expect(screen.getByTestId('article-corrections')).toHaveTextContent('Siffran är 12 procent.');
    await userEvent.click(screen.getByTestId('article-corrected'));
    expect(screen.getByTestId('article-corrections')).toHaveFocus();
    expect(open).not.toHaveBeenCalled();
  });
});
