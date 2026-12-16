import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnalysisSummary, makeLinkedAnalysis } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';

const resource = vi.hoisted(() => ({
  listArticleAnalyses: vi.fn(),
  listAnalyses: vi.fn(),
  linkAnalysis: vi.fn(),
  handleWithdrawal: vi.fn(),
}));
vi.mock('../resources/editorialResource', () => resource);
const { AnalysisLinks } = await import('./AnalysisLinks');

const WITHDRAWN = makeLinkedAnalysis({
  status: 'withdrawn',
  withdrawnAt: '2026-12-17T10:00:00Z',
  flagged: true,
});
const onLinked = vi.fn();
const show = (isAnalysis = false) =>
  renderAsEditor(<AnalysisLinks articleId="a-1" isAnalysis={isAnalysis} onLinked={onLinked} />);

describe('the analyses that an article builds on (FR6)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    resource.listArticleAnalyses.mockImplementation(() => answered([]));
    resource.listAnalyses.mockImplementation(() =>
      answered({
        sources: [],
        failures: [],
        analyses: [
          makeAnalysisSummary(),
          makeAnalysisSummary({ id: 'n-2', title: { sv: 'Skolan', en: null } }),
        ],
      }),
    );
  });

  it('links an analysis that the editor searches for (FR6.1, FR6.2)', async () => {
    const linked = makeLinkedAnalysis({ id: 'n-2', title: { sv: 'Skolan', en: null } });
    resource.linkAnalysis.mockImplementation(() =>
      answered({ outcome: 'done', analyses: [linked] }),
    );
    show();
    expect(await screen.findByTestId('no-links')).toBeInTheDocument();
    expect(resource.listAnalyses).not.toHaveBeenCalled();
    await userEvent.click(screen.getByTestId('add-link'));
    await userEvent.type(await screen.findByLabelText('Sök i analysernas rubriker'), 'sko');
    await waitFor(() => expect(screen.getAllByTestId('choose-analysis')).toHaveLength(1));
    await userEvent.click(screen.getByRole('button', { name: /Skolan/ }));

    expect(resource.linkAnalysis).toHaveBeenCalledWith('a-1', 'n-2', true);
    expect(await screen.findByTestId('linked-analysis')).toHaveTextContent(
      /Skolan.*Länkad 16 december 2026 kl\. 09:00 av Anna/,
    );
    expect(screen.getByRole('link', { name: 'Skolan' })).toHaveAttribute(
      'href',
      '/redaktion/analyser/n-2',
    );
    expect(screen.queryByTestId('analysis-chooser')).not.toBeInTheDocument();
    // Readers may have other sources now (review FR6.2).
    expect(onLinked).toHaveBeenCalledOnce();
    // The button that was used is gone: the keyboard stays in the panel (NFR5).
    expect(screen.getByRole('heading', { name: 'Bygger på analyser' })).toHaveFocus();
  });

  it('keeps the link to what the article was written from, and shows no flag of its own for it (drafts FR4.2)', async () => {
    resource.listArticleAnalyses.mockImplementation(() =>
      answered([WITHDRAWN, makeLinkedAnalysis({ id: 'n-2', title: { sv: 'Skolan', en: null } })]),
    );
    renderAsEditor(
      <AnalysisLinks articleId="a-1" isAnalysis={false} originId="n-1" onLinked={onLinked} />,
    );
    const [origin, other] = await screen.findAllByTestId('linked-analysis');
    expect(within(origin as HTMLElement).queryByRole('button')).not.toBeInTheDocument();
    expect(origin).toHaveTextContent('Artikeln är skriven från den här analysen');
    expect(within(other as HTMLElement).getByTestId('remove-link')).toBeInTheDocument();
  });

  it('does not offer what is already linked', async () => {
    resource.listArticleAnalyses.mockImplementation(() => answered([makeLinkedAnalysis()]));
    show();
    await userEvent.click(await screen.findByTestId('add-link'));
    expect(await screen.findByTestId('choose-analysis')).toHaveTextContent('Skolan');
  });

  it('removes a link (FR6.1)', async () => {
    resource.listArticleAnalyses.mockImplementation(() => answered([makeLinkedAnalysis()]));
    resource.linkAnalysis.mockImplementation(() => answered({ outcome: 'done', analyses: [] }));
    show();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Ta bort länken till Frågor om värmen' }),
    );
    expect(resource.linkAnalysis).toHaveBeenCalledWith('a-1', 'n-1', false);
    expect(await screen.findByTestId('no-links')).toBeInTheDocument();
  });

  it('cannot change the link when the article is the analysis (review FR4.3)', async () => {
    resource.listArticleAnalyses.mockImplementation(() => answered([WITHDRAWN]));
    show(true);
    expect(await screen.findByTestId('withdrawal-flag')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Analysen som publiceras' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /hanterad/i })).toBeInTheDocument();
    expect(screen.queryByTestId('add-link')).not.toBeInTheDocument();
    expect(screen.queryByTestId('remove-link')).not.toBeInTheDocument();
  });

  it('flags a withdrawn analysis until it is marked as handled (FR6.3, FR6.4)', async () => {
    resource.listArticleAnalyses.mockImplementation(() => answered([WITHDRAWN]));
    resource.handleWithdrawal.mockImplementation(() =>
      answered({
        outcome: 'done',
        analyses: [
          { ...WITHDRAWN, flagged: false, handledAt: '2026-12-17T11:00:00Z', handledBy: 'Bertil' },
        ],
      }),
    );
    show();
    expect(await screen.findByTestId('withdrawal-flag')).toHaveTextContent(
      /Analys återkallad.*Riksdagsmonitor har återkallat analysen\. Torgny fick veta det 17 december 2026 kl\. 11:00/,
    );
    await userEvent.click(screen.getByTestId('handle-withdrawal'));
    expect(resource.handleWithdrawal).toHaveBeenCalledWith('a-1', 'n-1');
    expect(await screen.findByTestId('withdrawal-handled')).toHaveTextContent('av Bertil');
    expect(screen.queryByTestId('withdrawal-flag')).not.toBeInTheDocument();
    expect(onLinked).not.toHaveBeenCalled();
  });

  it.each([
    ['the connection is lost', () => failed('network')],
    ['the analysis is gone', () => answered({ outcome: 'not_found' })],
  ])('says so and shows how it is now when %s', async (_, result) => {
    resource.listArticleAnalyses.mockImplementationOnce(() => answered([WITHDRAWN]));
    resource.handleWithdrawal.mockImplementation(result);
    show();
    await userEvent.click(await screen.findByTestId('handle-withdrawal'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Det är osäkert');
    // Loaded again: somebody else had removed the link.
    expect(await screen.findByTestId('no-links')).toBeInTheDocument();
  });

  it('says when the links could not be loaded, and tries again', async () => {
    resource.listArticleAnalyses.mockImplementationOnce(() => failed('network'));
    show();
    await userEvent.click(await screen.findByTestId('load-retry'));
    expect(await screen.findByTestId('no-links')).toBeInTheDocument();
  });
});
