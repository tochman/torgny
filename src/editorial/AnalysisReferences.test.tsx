import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnalysis } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { Analysis } from './analysisModel';

const markReference = vi.hoisted(() => vi.fn());
vi.mock('../resources/editorialResource', () => ({ markReference }));
const { Reference, ReferenceCount } = await import('./AnalysisReferences');

const URL = 'https://data.riksdagen.se/HD1';
const MARK = { address: URL, markedBy: 'Anna', markedAt: '2026-12-16T08:00:00Z' };

function show(address: string | null, { name = 'Värmen', marks = [] as Analysis['marks'] } = {}) {
  const onChanged = vi.fn();
  const analysis = makeAnalysis({ marks });
  renderAsEditor(
    <Reference
      analysis={analysis}
      name={name}
      address={address}
      linkTestId="link"
      onChanged={onChanged}
    />,
  );
  return onChanged;
}
const state = () => screen.getByTestId('reference').dataset.state;

describe('a reference in an analysis (review FR3)', () => {
  beforeEach(() => markReference.mockReset());

  it('is marked as unavailable by an editor (FR3.4)', async () => {
    const changed = makeAnalysis({ marks: [MARK] });
    markReference.mockImplementation(() => answered({ outcome: 'done', analysis: changed }));
    const onChanged = show(URL);
    expect(state()).toBe('available');
    expect(screen.getByRole('link', { name: 'Värmen' })).toHaveAttribute('href', URL);
    await userEvent.click(screen.getByRole('button', { name: 'Markera som otillgänglig: Värmen' }));
    expect(markReference).toHaveBeenCalledWith('n-1', URL, true);
    expect(onChanged).toHaveBeenCalledWith(changed);
  });

  it('shows who marked it and when, and the mark can be removed (FR3.4)', async () => {
    markReference.mockImplementation(() => answered({ outcome: 'done', analysis: makeAnalysis() }));
    show(URL, { marks: [MARK] });
    expect(state()).toBe('unavailable');
    expect(screen.getByTestId('reference-state')).toHaveTextContent(
      'Markerad som otillgänglig av Anna 16 december 2026 kl. 09:00.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Ta bort markeringen av Värmen' }));
    expect(markReference).toHaveBeenCalledWith('n-1', URL, false);
  });

  it.each([
    [null, 'missing', 'Källan har inte angett någon adress.'],
    ['http://example.org/a', 'unusable', 'http://example.org/a'],
    ['javascript:alert(1)', 'unusable', 'javascript:alert(1)'],
  ])('shows %s as text, with nothing to follow or mark (FR3.3)', (address, expected, text) => {
    show(address, { name: '' });
    expect(state()).toBe(expected);
    expect(screen.getByTestId('reference')).toHaveTextContent('Referens utan namn');
    expect(screen.getByTestId('reference-state')).toHaveTextContent(text);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('says when the mark could not be changed', async () => {
    markReference.mockImplementation(() => failed('network'));
    const onChanged = show(URL);
    await userEvent.click(screen.getByTestId('mark-reference'));
    expect(screen.getByRole('alert')).toHaveTextContent('Markeringen kunde inte ändras');
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('counts the references, and those that cannot be followed (FR2.3)', () => {
    const evidence = { source: 'imf', excerpt: null, url: null };
    const finding = { statement: 'F', confidence: 'high' as const, evidence: [evidence] };
    const analysis = makeAnalysis({
      documents: [
        { id: 'HD1', title: null, url: URL },
        { id: 'HD2', title: null, url: 'http://x.se' },
      ],
      specialists: [
        {
          role: 'R',
          summary: null,
          confidence: 'low',
          // The same source behind two findings is one reference.
          findings: [finding, { ...finding, evidence: [{ ...evidence, excerpt: 'annat' }] }],
          openQuestions: [],
        },
      ],
      marks: [MARK],
    });
    renderAsEditor(<ReferenceCount analysis={analysis} />);
    expect(screen.getAllByRole('definition').map((item) => item.textContent)).toEqual([
      '3',
      '1',
      '1',
      '1',
    ]);
  });
});
