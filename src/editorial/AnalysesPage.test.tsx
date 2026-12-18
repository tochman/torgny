import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnalysisSummary } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { AnalysesOverview } from './analysisModel';

const listAnalyses = vi.hoisted(() => vi.fn());
vi.mock('../resources/editorialResource', () => ({ listAnalyses }));
const { AnalysesPage } = await import('./AnalysesPage');
const { lastListSearch } = await import('./paths');

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
const source = (overrides: Partial<AnalysesOverview['sources'][number]> = {}) => ({
  id: 'riksdagsmonitor',
  name: 'Riksdagsmonitor',
  readAt: hoursAgo(1),
  ...overrides,
});
const ANALYSES = [
  makeAnalysisSummary(),
  makeAnalysisSummary({
    id: 'n-2',
    title: { sv: null, en: 'Committee week' },
    type: 'committeeReports',
    status: 'corrected',
  }),
  makeAnalysisSummary({
    id: 'n-3',
    title: { sv: 'Skolan', en: null },
    type: 'new-kind',
    status: 'withdrawn',
  }),
];
const show = (overview: Partial<AnalysesOverview> = {}) => {
  listAnalyses.mockImplementation(() =>
    answered({ sources: [source()], analyses: ANALYSES, failures: [], ...overview }),
  );
  renderAsEditor(<AnalysesPage />);
};
const titles = () => screen.queryAllByTestId('analysis-row-link').map((link) => link.textContent);

describe('the list of analyses (FR4)', () => {
  beforeEach(() => listAnalyses.mockReset());

  it('uses the same page layout as the article list, and remembers its filters for the way back (US-0613 FR4.1, FR1.4)', async () => {
    listAnalyses.mockImplementation(() =>
      answered({ sources: [source()], analyses: ANALYSES, failures: [] }),
    );
    renderAsEditor(<AnalysesPage />, { path: '/redaktion/analyser?status=withdrawn' });
    await screen.findAllByTestId('analysis-row');
    const bar = within(screen.getByTestId('filter-bar'));
    expect(bar.getByTestId('analyses-search')).toBeInTheDocument();
    expect(bar.getByTestId('analyses-status')).toHaveValue('withdrawn');
    expect(titles()).toEqual(['Skolan']);
    expect(lastListSearch.analyses).toBe('?status=withdrawn');
  });

  it('shows title, type, source, date and status, in the given order (FR4.1, FR4.2)', async () => {
    show();
    const rows = await screen.findAllByTestId('analysis-row');
    expect(titles()).toEqual(['Frågor om värmen', 'Committee week', 'Skolan']);
    expect(rows[0]).toHaveTextContent(
      /Ny.*Interpellationer.*Riksdagsmonitor.*Publicerad av källan 15 december 2026/,
    );
    expect(rows[1]).toHaveTextContent(/Rättad.*Utskottsbetänkanden/);
    expect(rows[2]).toHaveTextContent(/Återkallad.*new-kind/);
    expect(screen.getByRole('link', { name: 'Committee week' })).toHaveAttribute('lang', 'en');
    expect(screen.getByRole('link', { name: 'Skolan' })).toHaveAttribute(
      'href',
      '/redaktion/analyser/n-3',
    );
  });

  it('says that Torgny has not approved or published them (FR4.6)', async () => {
    show();
    expect(await screen.findByTestId('analyses-intro')).toHaveTextContent(
      'Torgny har varken godkänt eller publicerat dem',
    );
  });

  it.each([{ decision: 'selected' }, { published: true }] as const)(
    'stops saying so when one has %o (review FR2.4)',
    async (overrides) => {
      show({ analyses: [...ANALYSES, makeAnalysisSummary({ id: 'n-4', ...overrides })] });
      const intro = await screen.findByTestId('analyses-intro');
      expect(intro).not.toHaveTextContent('varken');
      expect(intro).toHaveTextContent('Läsarna ser bara dem som är publicerade på Torgny.');
    },
  );

  it("shows Torgny's decision beside the source's status, and filters by it (review FR2.1)", async () => {
    show({
      analyses: [
        makeAnalysisSummary(),
        makeAnalysisSummary({ id: 'n-2', title: { sv: 'Vald', en: null }, decision: 'selected' }),
        makeAnalysisSummary({
          id: 'n-3',
          title: { sv: 'Ute', en: null },
          decision: 'needs_review',
          published: true,
        }),
      ],
    });
    const rows = await screen.findAllByTestId('analysis-row');
    expect(rows[0]).toHaveTextContent(/Ny.*Torgny: Obeslutad/);
    expect(rows[1]).toHaveTextContent(/Ny.*Torgny: Utvald/);
    expect(screen.getAllByTestId('analysis-is-published')).toHaveLength(1);
    expect(rows[2]).toHaveTextContent('Publicerad på Torgny');
    const filter = screen.getByLabelText('Torgnys beslut');
    await userEvent.selectOptions(filter, 'Utvald');
    expect(titles()).toEqual(['Vald']);
    await userEvent.selectOptions(filter, 'Obeslutad');
    expect(titles()).toEqual(['Frågor om värmen']);
    await userEvent.selectOptions(filter, '');
    expect(titles()).toHaveLength(3);
  });

  it('filters by status and searches titles in both languages (FR4.3)', async () => {
    show();
    await screen.findAllByTestId('analysis-row');
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'withdrawn');
    expect(titles()).toEqual(['Skolan']);
    await userEvent.selectOptions(screen.getByLabelText('Status'), '');
    await userEvent.type(screen.getByLabelText('Sök i analysernas rubriker'), 'HEAT');
    expect(titles()).toEqual(['Frågor om värmen']);
    await userEvent.type(screen.getByLabelText('Sök i analysernas rubriker'), 'x');
    expect(screen.getByTestId('analyses-count')).toHaveTextContent('Inga analyser stämmer');
  });

  it('shows failed fetches apart from the list, with id, reason and time (FR4.4)', async () => {
    const failure = { sourceName: 'Riksdagsmonitor', failedAt: '2026-12-15T11:00:00Z' };
    show({
      failures: [
        { ...failure, externalId: '2026-12-14-trasig', reason: 'format', detail: 'languages' },
        { ...failure, externalId: '2026-12-13-borta', reason: 'something-new' },
      ],
    });
    const [first, second] = within(await screen.findByTestId('fetch-failures')).getAllByTestId(
      'fetch-failure',
    );
    expect(first).toHaveTextContent(
      /2026-12-14-trasig.*avtalade formatet\. \(languages\).*15 december 2026 kl\. 12:00/,
    );
    expect(second).toHaveTextContent('Okänt fel.');
    expect(titles()).toHaveLength(3);
  });

  it('shows when the source was last read (FR4.5)', async () => {
    show();
    expect(await screen.findByTestId('source-read')).toHaveTextContent(
      /^Riksdagsmonitor lästes senast .* kl\. \d\d:\d\d\.$/,
    );
    expect(screen.queryByTestId('source-late')).not.toBeInTheDocument();
  });

  it('warns after three hours, and says why (FR4.5, NFR9)', async () => {
    show({
      sources: [
        source({
          readAt: hoursAgo(3.1),
          failedAt: hoursAgo(0.1),
          failure: 'status',
          failureDetail: '404',
        }),
      ],
    });
    const warning = await screen.findByRole('alert');
    expect(warning).toHaveTextContent('nya analyser kan saknas');
    expect(warning).toHaveTextContent('Källan svarade med ett fel. (404)');
  });

  it('warns when the source has never been read (FR4.5)', async () => {
    show({ sources: [source({ readAt: undefined })], analyses: [] });
    expect(await screen.findByRole('alert')).toHaveTextContent('har inte kunnat läsas än');
    expect(screen.getByTestId('analyses-count')).toHaveTextContent('Inga analyser har tagits emot');
  });

  it('says when the list could not be loaded, and tries again', async () => {
    show();
    await screen.findAllByTestId('analysis-row');
    listAnalyses.mockImplementationOnce(() => failed('network'));
    renderAsEditor(<AnalysesPage />);
    await userEvent.click(await screen.findByTestId('load-retry'));
    expect(await screen.findAllByTestId('analysis-row')).toHaveLength(6);
  });
});
