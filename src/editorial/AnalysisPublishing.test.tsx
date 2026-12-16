import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnalysis } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { Analysis, LinkedArticle } from './analysisModel';

const prepareAnalysis = vi.hoisted(() => vi.fn());
vi.mock('../resources/editorialResource', () => ({ prepareAnalysis }));
const { AnalysisPublishing } = await import('./AnalysisPublishing');

const article = (overrides: Partial<LinkedArticle> = {}): LinkedArticle => ({
  id: 'a-1',
  headline: 'Frågor om värmen',
  state: 'published',
  flagged: false,
  language: 'sv',
  version: 'v1',
  ...overrides,
});
function show(overrides: Partial<Analysis> = {}) {
  const onReload = vi.fn();
  const analysis = makeAnalysis({ decision: 'selected', version: 'v1', ...overrides });
  renderAsEditor(
    <Routes>
      <Route path="/redaktion/artiklar/:id" element={<p>Artikelns sida</p>} />
      <Route path="*" element={<AnalysisPublishing analysis={analysis} onReload={onReload} />} />
    </Routes>,
  );
  return { onReload, analysis };
}
const prepare = () => userEvent.click(screen.getByRole('button', { name: 'Förbered på svenska' }));

describe('publishing an analysis (review FR4)', () => {
  beforeEach(() => prepareAnalysis.mockReset());

  it('makes the article in one language and goes to it (FR4.1, FR4.7)', async () => {
    prepareAnalysis.mockImplementation(() => answered({ outcome: 'done', id: 'a-9' }));
    const { analysis } = show();
    expect(screen.getByRole('button', { name: 'Förbered på engelska' })).toBeInTheDocument();
    await prepare();
    expect(prepareAnalysis).toHaveBeenCalledWith({
      analysis,
      language: 'sv',
      articleId: expect.stringMatching(/^[0-9a-f-]{36}$/),
      slug: 'fragor-om-varmen',
    });
    expect(await screen.findByText('Artikelns sida')).toBeInTheDocument();
  });

  it('offers only the languages that have a text', () => {
    const { sv } = makeAnalysis().languages;
    show({ languages: { sv, en: null } });
    expect(screen.queryByTestId('prepare-en')).not.toBeInTheDocument();
  });

  it.each([
    [{ decision: undefined }, 'Analysen måste först väljas ut.'],
    [{ decision: 'held' }, 'Analysen måste först väljas ut.'],
    [{ status: 'withdrawn' }, 'Källan har återkallat analysen'],
  ] as const)('is not offered for %o (FR4.2)', (overrides, text) => {
    show(overrides);
    expect(screen.getByTestId('publishing-not-possible')).toHaveTextContent(text);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('leads to the article that exists, with its state, and not to a second one', () => {
    show({ articles: [article({ flagged: true })] });
    const swedish = within(screen.getByTestId('publishing-sv'));
    expect(swedish.getByRole('link', { name: 'Öppna artikeln (Svenska)' })).toHaveAttribute(
      'href',
      '/redaktion/artiklar/a-1',
    );
    expect(screen.getByTestId('publishing-sv')).toHaveTextContent('Publicerad');
    expect(swedish.getByTestId('publishing-flag')).toBeInTheDocument();
    expect(swedish.queryByRole('button')).not.toBeInTheDocument();
  });

  it('says when the article has an older version, and changes it when the new one is selected', async () => {
    prepareAnalysis.mockImplementation(() => answered({ outcome: 'done', id: 'a-1' }));
    show({ version: 'v2', articles: [article()] });
    expect(screen.getByTestId('publishing-older')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Byt till versionen som visas här' }));
    expect(await screen.findByText('Artikelns sida')).toBeInTheDocument();
  });

  it('does not change to a version that nobody has selected (FR4.2)', () => {
    show({ version: 'v2', decision: undefined, articles: [article()] });
    expect(screen.getByTestId('publishing-older')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it.each([
    ['a newer version has arrived', () => answered({ outcome: 'new_version' }), 'En nyare version'],
    ['the connection is lost', () => failed('network'), 'Det är osäkert om artikeln skapades'],
  ])('says so and shows how it is now when %s', async (_, result, text) => {
    prepareAnalysis.mockImplementation(result);
    const { onReload } = show();
    await prepare();
    expect(screen.getByRole('alert')).toHaveTextContent(text);
    expect(onReload).toHaveBeenCalled();
    // Trying again asks for the same article, so that there cannot be two.
    await prepare();
    const [first, second] = prepareAnalysis.mock.calls.map(
      ([request]) => (request as { articleId: string }).articleId,
    );
    expect(second).toBe(first);
  });
});
