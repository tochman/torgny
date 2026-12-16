import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnalysis } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { Analysis } from './analysisModel';

const decideOnAnalysis = vi.hoisted(() => vi.fn());
vi.mock('../resources/editorialResource', () => ({ decideOnAnalysis }));
const { AnalysisDecision } = await import('./AnalysisDecision');

function show(overrides: Partial<Analysis> = {}) {
  const props = { onChanged: vi.fn(), onReload: vi.fn() };
  const analysis = makeAnalysis(overrides);
  renderAsEditor(<AnalysisDecision analysis={analysis} {...props} />);
  return { ...props, analysis };
}
const choose = (name: RegExp) => userEvent.click(screen.getByRole('radio', { name }));
const save = () => userEvent.click(screen.getByRole('button', { name: 'Spara beslutet' }));
const note = () => screen.getByLabelText('Anteckning');

describe('deciding on an analysis (review FR1)', () => {
  beforeEach(() => decideOnAnalysis.mockReset());

  it('records a decision with a note on the version shown (FR1.1, FR1.2, FR1.4)', async () => {
    const decided = makeAnalysis({ decision: 'selected' });
    decideOnAnalysis.mockImplementation(() => answered({ outcome: 'done', analysis: decided }));
    const { onChanged, analysis } = show();
    expect(screen.getByTestId('analysis-decision')).toHaveTextContent('Torgny: Obeslutad');
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    await choose(/^Utvald/);
    await userEvent.type(note(), 'Bra underlag');
    await save();
    expect(decideOnAnalysis).toHaveBeenCalledWith(analysis, 'selected', 'Bra underlag');
    expect(onChanged).toHaveBeenCalledWith(decided);
    expect(screen.getByTestId('decision-message')).toHaveTextContent('Beslutet är sparat.');
    expect(note()).toHaveValue('');
  });

  it('asks for a choice, and for a reason when it is rejected (FR1.3)', async () => {
    show();
    await save();
    expect(screen.getByText('Välj ett beslut.')).toBeInTheDocument();
    expect(screen.getAllByRole('radio')[0]).toHaveFocus();
    await choose(/^Avvisad/);
    await userEvent.type(note(), '  ');
    await save();
    expect(note()).toHaveAccessibleDescription(/Skriv varför analysen avvisas\./);
    expect(note()).toHaveFocus();
    expect(decideOnAnalysis).not.toHaveBeenCalled();
  });

  it('shows what the database refuses', async () => {
    decideOnAnalysis.mockImplementation(() =>
      answered({ outcome: 'problems', problems: [{ field: 'note', reason: 'too_long' }] }),
    );
    show();
    await choose(/^Vilande/);
    await save();
    expect(note()).toHaveAccessibleDescription(/högst 2 000 tecken/);
  });

  it('keeps the note and offers the newer version when one has arrived (FR1.5)', async () => {
    decideOnAnalysis.mockImplementation(() => answered({ outcome: 'new_version' }));
    const { onReload, onChanged } = show();
    await choose(/^Utvald/);
    await userEvent.type(note(), 'Min tanke');
    await save();
    expect(screen.getByTestId('decision-new-version')).toHaveTextContent('En nyare version');
    expect(onReload).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Visa den nyare versionen' }));
    expect(onReload).toHaveBeenCalled();
    expect(note()).toHaveValue('Min tanke');
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('cannot select a withdrawn analysis (FR1.7)', () => {
    show({ status: 'withdrawn' });
    expect(screen.queryByTestId('decide-selected')).not.toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByTestId('decision-withdrawn')).toBeInTheDocument();
  });

  it.each([
    ['the connection is lost', () => failed('network'), 'Det är osäkert om beslutet sparades'],
    ['it was withdrawn meanwhile', () => answered({ outcome: 'withdrawn' }), 'har återkallat'],
  ])('says so and shows how it is now when %s', async (_, result, text) => {
    decideOnAnalysis.mockImplementation(result);
    const { onReload } = show();
    await choose(/^Utvald/);
    await save();
    expect(screen.getByRole('alert')).toHaveTextContent(text);
    expect(onReload).toHaveBeenCalled();
  });

  it('shows every decision, with the version it was about (FR1.4, FR2.2)', () => {
    const at = { decidedBy: 'Anna', decidedAt: '2026-12-16T08:00:00Z' };
    show({
      version: 'v2',
      decisions: [
        { version: 'v2', decision: 'held', note: 'Vänta', ...at },
        { version: 'v1', decision: 'selected', ...at },
      ],
    });
    const [latest, earlier] = screen.getAllByTestId('decision-record');
    expect(latest).toHaveTextContent(
      /Vilande av Anna 16 december 2026 kl\. 09:00\. Gäller versionen som visas här\. ?Vänta/,
    );
    expect(earlier).toHaveTextContent(/Utvald.*Gäller version v1\./);
    // The decision on v1 does not count for v2.
    expect(screen.getByTestId('decision-outdated')).toBeInTheDocument();
  });
});
