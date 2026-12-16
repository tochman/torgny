import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnalysis } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { Analysis } from './analysisModel';

const { getAnalysis, getDrafts, decideOnAnalysis } = vi.hoisted(() => ({
  getAnalysis: vi.fn(),
  getDrafts: vi.fn(),
  decideOnAnalysis: vi.fn(),
}));
vi.mock('../resources/editorialResource', () => ({ getAnalysis, getDrafts, decideOnAnalysis }));
getDrafts.mockImplementation(() => answered({ drafts: [], monthCostUsd: 0, budgetUsd: 10 }));
const { AnalysisPage } = await import('./AnalysisPage');

const show = async (overrides: Partial<Analysis> = {}) => {
  getAnalysis.mockImplementation(() => answered(makeAnalysis(overrides)));
  renderAsEditor(<AnalysisPage id="n-1" />);
  await screen.findByTestId('analysis-body');
};
const { sv } = makeAnalysis().languages;

describe('reading an analysis (FR5)', () => {
  beforeEach(() => getAnalysis.mockReset());

  it('names the source, links to it and says that it is made with AI (FR5.2)', async () => {
    await show();
    expect(getAnalysis).toHaveBeenCalledWith('n-1');
    expect(screen.getByTestId('analysis-origin')).toHaveTextContent(
      'Analysen är gjord med AI av Riksdagsmonitor. Torgny har varken godkänt eller publicerat den.',
    );
    expect(screen.getByRole('link', { name: 'Läs analysen hos Riksdagsmonitor' })).toHaveAttribute(
      'href',
      'https://riksdagsmonitor.example.org/sv.html',
    );
  });

  it.each([{ decision: 'selected' }, { published: true }] as const)(
    'no longer says that it is not approved or published with %o (review FR2.4)',
    async (overrides) => {
      await show(overrides);
      expect(screen.getByTestId('analysis-origin')).toHaveTextContent('gjord med AI');
      expect(screen.queryByTestId('analysis-not-approved')).not.toBeInTheDocument();
    },
  );

  it('shows the decision after it is made, and keeps the note over a newer version (review FR1.5, FR2.2)', async () => {
    await show({ version: 'v1' });
    await userEvent.click(screen.getByRole('button', { name: 'Till beslutet' }));
    expect(screen.getByRole('heading', { name: 'Torgnys beslut' })).toHaveFocus();

    decideOnAnalysis.mockImplementationOnce(() => answered({ outcome: 'new_version' }));
    getAnalysis.mockImplementation(() => answered(makeAnalysis({ version: 'v2' })));
    await userEvent.click(screen.getByTestId('decide-selected'));
    await userEvent.type(screen.getByTestId('decision-note'), 'Min tanke');
    await userEvent.click(screen.getByTestId('decide'));
    await userEvent.click(screen.getByTestId('decision-load'));
    await waitFor(() => expect(screen.getByTestId('analysis-facts')).toHaveTextContent('v2'));
    expect(screen.getByTestId('decision-note')).toHaveValue('Min tanke');
    expect(screen.queryByTestId('decision-new-version')).not.toBeInTheDocument();

    const decided = makeAnalysis({ version: 'v2', decision: 'selected' });
    decideOnAnalysis.mockImplementationOnce(() => answered({ outcome: 'done', analysis: decided }));
    await userEvent.click(screen.getByTestId('decide'));
    expect(decideOnAnalysis.mock.lastCall?.[0]).toMatchObject({ version: 'v2' });
    expect(await screen.findByTestId('prepare-sv')).toBeInTheDocument();
    expect(screen.queryByTestId('analysis-not-approved')).not.toBeInTheDocument();
  });

  it('shows the text, dates, period, version and corrections (FR5.1)', async () => {
    await show({ changes: [{ on: '2026-12-16', kind: 'corrected', reason: 'Fel siffra.' }] });
    expect(screen.getByRole('heading', { level: 1, name: 'Frågor om värmen' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Vad som hände' })).toBeInTheDocument();
    expect(screen.getByTestId('analysis-facts')).toHaveTextContent(
      /15 december 2026.*16 december 2026.*7 december 2026 – 11 december 2026.*0123456789abcdef/,
    );
    expect(screen.getByTestId('analysis-changes')).toHaveTextContent(
      'Rättad 16 december 2026: Fel siffra.',
    );
  });

  it("shows documents and the specialists' findings with confidence and sources (FR5.1)", async () => {
    await show({
      documents: [
        { id: 'HD1', title: 'Värmen', url: 'https://data.riksdagen.se/HD1' },
        { id: 'HD2', title: null, url: 'http://unsafe.example.org' },
      ],
      specialists: [
        {
          role: 'Risk analyst',
          summary: 'Prices may rise.',
          confidence: 'medium',
          findings: [
            {
              statement: 'The sale is not decided.',
              confidence: 'high',
              evidence: [
                { source: 'HD1', excerpt: 'planerar', url: 'https://data.riksdagen.se/HD1' },
                { source: 'imf', excerpt: null, url: null },
              ],
            },
          ],
          openQuestions: ['Who buys?'],
        },
      ],
    });
    const documents = screen.getByTestId('analysis-documents');
    expect(within(documents).getByRole('link', { name: 'Värmen (HD1)' })).toBeInTheDocument();
    // Only https can be followed (FR5.5).
    expect(within(documents).getAllByRole('link')).toHaveLength(1);
    expect(documents).toHaveTextContent('HD2');

    const evidence = screen.getByTestId('analysis-evidence');
    expect(evidence).toHaveTextContent('gäller texten');
    expect(evidence).toHaveTextContent(/Risk analyst.*Medelhög säkerhet.*Prices may rise\./);
    expect(within(evidence).getByTestId('finding')).toHaveTextContent(
      /The sale is not decided\. \(Hög säkerhet\).*HD1.*planerar.*imf/,
    );
    expect(within(evidence).getByTestId('open-question')).toHaveTextContent('Who buys?');
  });

  it('says what the source has not given (FR3.2)', async () => {
    await show({ covers: null });
    expect(screen.getByTestId('analysis-documents')).toHaveTextContent('inte angett');
    expect(screen.getByTestId('analysis-evidence')).toHaveTextContent('inte lämnat något underlag');
    expect(screen.getByTestId('analysis-facts')).toHaveTextContent('Inte angiven');
  });

  it('switches between the languages (FR5.3)', async () => {
    await show();
    expect(screen.getByTestId('analysis-language-sv')).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'På engelska' }));
    expect(screen.getByTestId('analysis-title')).toHaveTextContent('Questions about the heat');
    expect(screen.getByTestId('analysis-text')).toHaveTextContent('A member asks.');
    expect(screen.getByTestId('analysis-text').closest('[lang]')).toHaveAttribute('lang', 'en');
    expect(screen.getByTestId('analysis-page-link')).toHaveAttribute(
      'href',
      'https://riksdagsmonitor.example.org/en.html',
    );
  });

  it('shows the only language there is, and says that the other is missing (FR5.3)', async () => {
    const { en } = makeAnalysis().languages;
    await show({ languages: { sv: null, en }, title: { sv: null, en: 'Only English' } });
    expect(screen.getByTestId('language-missing')).toHaveTextContent(
      'Analysen finns inte på svenska.',
    );
    expect(screen.getByTestId('analysis-text')).toHaveTextContent('A member asks.');
    expect(screen.queryByTestId('analysis-language-sv')).not.toBeInTheDocument();
  });

  it('shows the last text of a withdrawn analysis, under a clear notice (FR5.4)', async () => {
    await show({
      status: 'withdrawn',
      withdrawnAt: '2026-12-17T10:00:00Z',
      changes: [{ on: '2026-12-17', kind: 'withdrawn', reason: 'Fel källa.' }],
    });
    expect(screen.getByRole('alert')).toHaveTextContent(
      /Riksdagsmonitor återkallade analysen 17 december 2026.*Skäl: Fel källa\..*före återkallelsen/,
    );
    expect(screen.getByTestId('analysis-text')).toHaveTextContent('En ledamot frågar.');
  });

  it('shows HTML as text, and tables in a frame that the keyboard reaches (FR5.5)', async () => {
    const body =
      '<img src=x onerror="alert(1)"> [här](#rm-a) `kod`\n\n| A | B |\n|---|---|\n| 1 | **2** |';
    await show({ languages: { sv: sv && { ...sv, body }, en: null } });
    const text = screen.getByTestId('analysis-text');
    expect(text).toHaveTextContent('<img src=x onerror="alert(1)"> här kod');
    expect(text.querySelector('img')).toBeNull();
    expect(within(text).queryByRole('link')).not.toBeInTheDocument();
    const frame = within(text).getByRole('group', { name: 'Tabell 1, kan rullas i sidled' });
    expect(frame).toHaveAttribute('tabindex', '0');
    expect(within(frame).getByRole('columnheader', { name: 'B' })).toBeInTheDocument();
    expect(within(frame).getByText('2').tagName).toBe('STRONG');
  });

  it('shows headings on every level, lists and quotes (FR5.5)', async () => {
    const body =
      '## Två\n### Tre\n#### Fyra\n- **a**\n- *b*\n\n3. c\n\n> Ett [citat](https://x.se/1)';
    await show({ languages: { sv: sv && { ...sv, body }, en: null } });
    const text = within(screen.getByTestId('analysis-text'));
    for (const [level, name] of [
      [3, 'Två'],
      [4, 'Tre'],
      [5, 'Fyra'],
    ] as const) {
      expect(text.getByRole('heading', { level, name })).toBeInTheDocument();
    }
    expect(text.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['a', 'b', 'c']);
    expect(text.getAllByRole('list')[1]).toHaveAttribute('start', '3');
    expect(text.getByRole('blockquote')).toHaveTextContent('Ett citat');
    const link = text.getByRole('link', { name: 'citat' });
    expect(link).toHaveAttribute('href', 'https://x.se/1');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('lists the articles that build on it, with flags (FR6.2, FR6.3)', async () => {
    await show({
      articles: [
        { id: 'a-1', headline: 'Värmen säljs', state: 'published', flagged: true },
        { id: 'a-2', headline: 'Ett utkast', state: 'draft', flagged: false },
        // It publishes the analysis itself, and is shown with the publishing (review FR4.7).
        { id: 'a-3', headline: 'Själv', state: 'draft', flagged: false, language: 'sv' },
      ],
    });
    const articles = screen.getByTestId('analysis-articles');
    expect(within(articles).getByRole('link', { name: 'Värmen säljs' })).toHaveAttribute(
      'href',
      '/redaktion/artiklar/a-1',
    );
    expect(within(articles).getAllByTestId('analysis-article-flag')).toHaveLength(1);
    // The analysis is not withdrawn, so this one is written from an earlier version (drafts FR6.1).
    expect(articles).toHaveTextContent('Analys ändrad eller återkallad');
    expect(articles).not.toHaveTextContent('Själv');
  });

  it('says when there is no such analysis, and when it could not be loaded', async () => {
    getAnalysis.mockImplementation(() => answered(null));
    const { unmount } = renderAsEditor(<AnalysisPage id="n-9" />);
    expect(await screen.findByTestId('analysis-not-found')).toBeInTheDocument();
    unmount();
    getAnalysis.mockImplementationOnce(() => failed('network'));
    getAnalysis.mockImplementation(() => answered(makeAnalysis()));
    renderAsEditor(<AnalysisPage id="n-1" />);
    await userEvent.click(await screen.findByTestId('load-retry'));
    expect(await screen.findByTestId('analysis-body')).toBeInTheDocument();
  });
});
