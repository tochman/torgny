import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BuiltOnAnalysis } from '../domain/article';
import { makeAnalysisProvenance, makeArticle } from '../test/factories';
import { renderWithProviders } from '../test/render';
import { AnalysisSources, AnalysisStatement, BuiltOnSources } from './ArticleSources';
import { ArticleView } from './ArticleView';

// Approved or not as each test says, whatever the line in use is right now.
const line = vi.hoisted((): { approvedOn: string | null } => ({ approvedOn: null }));
vi.mock('../domain/editorialLine', () => ({ EDITORIAL_LINE: line }));
beforeEach(() => {
  line.approvedOn = '2026-12-16';
});

describe('the sources of an external analysis (review FR5)', () => {
  it('says that it is written with AI, by whom, and that an editor chose it (review FR5.1)', () => {
    renderWithProviders(<AnalysisStatement analysis={makeAnalysisProvenance()} />);
    const statement = screen.getByRole('complementary', { name: 'Om texten' });
    expect(statement).toHaveTextContent(
      'Den här analysen är skriven med AI av Riksdagsmonitor. En redaktör på Torgny har valt att publicera den.',
    );
    expect(within(statement).getByRole('link')).toHaveAttribute(
      'href',
      'https://example.org/analys',
    );
  });

  it('names the source, dates, period and version (review FR5.2)', () => {
    renderWithProviders(<AnalysisSources analysis={makeAnalysisProvenance()} language="sv" />);
    const facts = screen.getByTestId('analysis-facts');
    expect(facts).toHaveTextContent('Publicerad av källan14 december 2026');
    expect(facts).toHaveTextContent('Senast ändrad av källan15 december 2026');
    expect(facts).toHaveTextContent('1 december 2026 till 13 december 2026');
    expect(facts).toHaveTextContent('a1b2c3d4e5f60718');
    expect(within(facts).getByRole('link', { name: 'Riksdagsmonitor' })).toHaveAttribute(
      'rel',
      'noopener noreferrer',
    );
  });

  it('shows each reference in one of four ways, and links only to those that can be followed (review FR3.3)', () => {
    renderWithProviders(<AnalysisSources analysis={makeAnalysisProvenance()} language="sv" />);
    const items = screen.getAllByTestId('source-reference');
    expect(items.map((item) => item.textContent)).toEqual([
      'Om elpriset (HD10458)',
      'HD10459 – källan har inte angett någon adress',
      'Referens utan namn – adressen från källan går inte att använda',
      'SCB – sidan är inte längre tillgänglig',
    ]);
    expect(screen.getAllByTestId('source-reference-link')).toHaveLength(1);
  });

  it('says when the source gave nothing, and fills in nothing (review FR3.5, FR5.3)', () => {
    const analysis = makeAnalysisProvenance({
      pageUrl: undefined,
      publishedOn: undefined,
      changedOn: undefined,
      covers: undefined,
      documents: [],
      findingSources: [],
    });
    renderWithProviders(<AnalysisSources analysis={analysis} language="sv" />);
    expect(screen.getAllByText('Källan har inte angett några.')).toHaveLength(2);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByText('Publicerad av källan')).not.toBeInTheDocument();
  });
});

const built: BuiltOnAnalysis = {
  id: 'a-1',
  title: 'Elpriset i riksdagen',
  language: 'sv',
  source: 'Riksdagsmonitor',
  version: 'a1b2c3d4e5f60718',
  pageUrl: 'https://example.org/analys',
};

describe('a piece that is written with the help of AI (drafts FR5)', () => {
  const piece = makeArticle({
    format: 'analysis',
    provenance: { writtenWithAi: true, builtOn: [built] },
  });

  it('says before the text whose opinion it is, how it is written and what Torgny stands for (drafts FR5.1)', () => {
    renderWithProviders(<ArticleView article={piece} />);
    const statement = screen.getByRole('complementary', { name: 'Om texten' });
    expect(statement).toHaveTextContent('Torgnys åsikt');
    expect(statement).toHaveTextContent('Skriven med hjälp av AI');
    expect(
      within(statement).getByRole('link', { name: 'Läs Torgnys redaktionella linje' }),
    ).toHaveAttribute('href', '/redaktionell-linje');
    expect(statement.compareDocumentPosition(screen.getByTestId('article-body'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('shows the analysis, and does not say that only the analysis is written with AI (drafts FR5.2)', () => {
    renderWithProviders(<ArticleView article={piece} />);
    const sources = screen.getByTestId('built-on-sources');
    expect(sources).toHaveTextContent(
      'Artikeln är skriven med hjälp av AI, utifrån analys från andra källor. Åsikterna är Torgnys och inte källornas:',
    );
    expect(sources).toHaveTextContent('Riksdagsmonitor, version a1b2c3d4e5f60718');
    expect(sources).not.toHaveTextContent('utanför redaktionen');
  });

  it('links to no page that does not exist (drafts FR1.1)', () => {
    line.approvedOn = null;
    renderWithProviders(<ArticleView article={piece} />);
    expect(screen.getByTestId('opinion-statement')).toHaveTextContent('Skriven med hjälp av AI');
    expect(screen.queryByTestId('editorial-line-link')).not.toBeInTheDocument();
  });
});

describe('the analyses that an own article builds on (review FR6.1)', () => {
  it('shows title, source, version and link, and says that the article is Torgny’s own', () => {
    renderWithProviders(
      <ArticleView article={makeArticle({ provenance: { builtOn: [built] } })} />,
    );
    const section = screen.getByRole('region', { name: 'Artikeln bygger på' });
    expect(section).toHaveTextContent('Artikeln är Torgnys egen.');
    expect(section).toHaveTextContent('Riksdagsmonitor, version a1b2c3d4e5f60718');
    expect(within(section).getByRole('link', { name: 'Elpriset i riksdagen' })).toHaveAttribute(
      'href',
      'https://example.org/analys',
    );
    expect(screen.queryByTestId('analysis-statement')).not.toBeInTheDocument();
    expect(screen.queryByTestId('opinion-statement')).not.toBeInTheDocument();
  });

  it('never calls a sponsored article Torgny’s own', () => {
    renderWithProviders(<BuiltOnSources analyses={[built]} origin="sponsored" />);
    expect(screen.getByTestId('built-on-sources')).not.toHaveTextContent('Torgnys egen');
  });

  it('is left out of an article without linked analyses', () => {
    renderWithProviders(<ArticleView article={makeArticle()} />);
    expect(screen.queryByTestId('built-on-sources')).not.toBeInTheDocument();
  });
});
