import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnalysis } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { Analysis, DraftAttempt, Specialist } from './analysisModel';

const { getDrafts, requestDraft } = vi.hoisted(() => ({
  getDrafts: vi.fn(),
  requestDraft: vi.fn(),
}));
vi.mock('../resources/editorialResource', () => ({ getDrafts, requestDraft }));
const { AnalysisDraft } = await import('./AnalysisDraft');

const specialists: Specialist[] = [
  {
    role: 'Risk analyst',
    summary: null,
    confidence: 'high',
    findings: [{ statement: 'S', confidence: 'high', evidence: [] }],
    openQuestions: [],
  },
];
const attempt = (overrides: Partial<DraftAttempt> = {}): DraftAttempt => ({
  language: 'sv',
  state: 'writing',
  requestedAt: '2026-12-16T08:00:00Z',
  requestedBy: 'Anna',
  ...overrides,
});
const stand = (...drafts: DraftAttempt[]) =>
  getDrafts.mockImplementation(() => answered({ drafts, monthCostUsd: 1.234, budgetUsd: 10 }));
const onReload = vi.fn();
const analysis = makeAnalysis({ decision: 'selected', version: 'v1', specialists });
const show = (overrides: Partial<Analysis> = {}) =>
  renderAsEditor(<AnalysisDraft analysis={{ ...analysis, ...overrides }} onReload={onReload} />);
const ask = () => screen.findByTestId('draft-ask');

describe('asking for a draft (drafts FR2)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    stand();
  });
  afterEach(() => vi.useRealTimers());

  it('asks in Swedish from the start, shows that it is written, and asks only once (drafts FR2.1, FR2.3, FR2.6)', async () => {
    requestDraft.mockImplementation(() => answered({ outcome: 'started' }));
    show();
    const button = await ask();
    expect(requestDraft).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Utkastets språk')).toHaveValue('sv');
    stand(attempt({ state: 'waiting' }));
    await userEvent.click(button);
    expect(requestDraft).toHaveBeenCalledWith(expect.objectContaining({ version: 'v1' }), 'sv');
    expect(await screen.findByRole('status')).toHaveTextContent('Utkastet väntar på att skrivas.');
    await userEvent.click(button);
    expect(requestDraft).toHaveBeenCalledOnce();
    // The other language is not stopped by it.
    await userEvent.selectOptions(screen.getByLabelText('Utkastets språk'), 'en');
    await userEvent.click(button);
    expect(requestDraft).toHaveBeenLastCalledWith(expect.anything(), 'en');
  });

  it('shows the cost of the month and the budget (drafts FR7.4)', async () => {
    show();
    expect(await screen.findByTestId('draft-cost')).toHaveTextContent(
      'Kostnad för utkast den här månaden: 1,23 av 10,00 US-dollar.',
    );
  });

  it.each([
    [{ decision: undefined }, 'Analysen måste först väljas ut.'],
    [{ decision: 'held' }, 'Analysen måste först väljas ut.'],
    [{ status: 'withdrawn' }, 'Källan har återkallat analysen'],
    [{ specialists: null }, 'Källan har inte lämnat något underlag'],
  ] as const)(
    'is not possible for %o, and says why (drafts FR2.1, FR3.2)',
    async (overrides, text) => {
      show(overrides);
      expect(await screen.findByTestId('draft-not-possible')).toHaveTextContent(text);
      expect(screen.queryByTestId('draft-ask')).not.toBeInTheDocument();
    },
  );

  it.each([
    ['not_set_up', 'Skrivaren är inte inställd än.'],
    ['line_not_approved', 'redaktionella linje är inte godkänd än'],
    ['budget', 'Månadens budget räcker inte'],
    ['too_large', 'för stor'],
  ])(
    'says in words why nothing was started: %s (drafts FR1.1, FR7.3, NFR7)',
    async (outcome, text) => {
      requestDraft.mockImplementation(() => answered({ outcome }));
      show();
      await userEvent.click(await ask());
      expect(await screen.findByRole('alert')).toHaveTextContent(text);
      expect(onReload).not.toHaveBeenCalled();
    },
  );

  it('leads to the page about the parties when the attitudes to them are missing (attitudes FR3.3)', async () => {
    requestDraft.mockImplementation(() => answered({ outcome: 'no_attitudes' }));
    show();
    await userEvent.click(await ask());
    const message = await screen.findByRole('alert');
    expect(message).toHaveTextContent('Torgnys hållning till partierna är inte vald än');
    expect(
      within(message).getByRole('link', { name: 'Till hållningen till partierna' }),
    ).toHaveAttribute('href', '/redaktion/partier');
    expect(onReload).not.toHaveBeenCalled();
  });

  it('loads the analysis again when it has changed', async () => {
    requestDraft.mockImplementation(() => answered({ outcome: 'new_version' }));
    show();
    await userEvent.click(await ask());
    expect(await screen.findByRole('alert')).toHaveTextContent('En nyare version har kommit.');
    expect(onReload).toHaveBeenCalledOnce();
  });

  it('never claims that nothing happened when the answer is lost', async () => {
    requestDraft.mockImplementation(() => failed('network'));
    show();
    const button = await ask();
    stand(attempt());
    await userEvent.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent('Det är osäkert');
    expect(screen.getByTestId('draft-sv')).toHaveTextContent('Utkastet skrivs.');
  });

  it.each([
    ['ai_unavailable', 'AI-tjänsten gick inte att nå.'],
    ['ai_key', 'godtog inte Torgnys nyckel'],
    ['ai_refused', 'avböjde att skriva'],
    ['ai_incomplete', 'blev inte färdig'],
    ['ai_timeout', 'för lång tid'],
    ['invalid_answer', 'följde inte reglerna'],
    ['not_stored', 'kunde inte sparas'],
    ['stopped', 'försöket avbröts'],
    ['something_new', 'Okänt fel.'],
  ])('says what went wrong and can be tried again: %s (drafts FR2.5)', async (failure, text) => {
    stand(attempt({ state: 'failed', failure }));
    requestDraft.mockImplementation(() => answered({ outcome: 'started' }));
    show();
    expect(await screen.findByTestId('draft-sv')).toHaveTextContent(text);
    await userEvent.click(screen.getByRole('button', { name: 'Försök igen' }));
    expect(requestDraft).toHaveBeenCalledOnce();
  });

  it('asks every 5 seconds until the draft is finished, links to it, and stops (drafts FR2.5)', async () => {
    vi.useFakeTimers();
    const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
    stand(attempt());
    show();
    await wait(0);
    expect(getDrafts).toHaveBeenCalledTimes(1);
    await wait(5000);
    expect(getDrafts).toHaveBeenCalledTimes(2);
    stand(attempt({ state: 'finished', articleId: 'a-9' }));
    await wait(5000);
    expect(
      within(screen.getByTestId('draft-sv')).getByRole('link', {
        name: 'Öppna utkastet (Svenska)',
      }),
    ).toHaveAttribute('href', '/redaktion/artiklar/a-9');
    expect(screen.getByTestId('draft-ask')).toHaveTextContent('Skriv ett utkast till');
    await wait(60_000);
    expect(getDrafts).toHaveBeenCalledTimes(3);
  });

  it('stops asking when the page is left', async () => {
    vi.useFakeTimers();
    stand(attempt());
    const { unmount } = show();
    await act(() => vi.advanceTimersByTimeAsync(0));
    unmount();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(getDrafts).toHaveBeenCalledTimes(1);
  });

  it('says when the drafts could not be loaded, and tries again', async () => {
    getDrafts.mockImplementationOnce(() => failed('network'));
    show();
    fireEvent.click(await screen.findByTestId('load-retry'));
    expect(await ask()).toBeInTheDocument();
  });
});
