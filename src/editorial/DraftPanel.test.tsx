import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEditorialArticle, makeWrittenDraft } from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { WrittenDraft } from './model';

const reviewDraft = vi.hoisted(() => vi.fn());
vi.mock('../resources/editorialResource', () => ({ reviewDraft }));
const { DraftPanel } = await import('./DraftPanel');

const onReviewed = vi.fn();
const onReload = vi.fn();
const show = (overrides: Partial<WrittenDraft> = {}) =>
  renderAsEditor(
    <DraftPanel
      articleId="a-1"
      draft={makeWrittenDraft(overrides)}
      language="sv"
      onReviewed={onReviewed}
      onReload={onReload}
    />,
  );
const CHANGED = { flagged: true, newestVersion: 'v2' };

describe('an article that the job wrote (drafts FR3.5, FR4.3, FR6)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('shows the claims with the marked ones first, and what the others point to (drafts FR3.5)', () => {
    show();
    const [marked, supported] = screen.getAllByTestId('claim');
    expect(marked).toHaveTextContent('Saknar stöd i analysenPriset har fördubblats.');
    expect(supported).not.toHaveTextContent('Saknar stöd');
    const pointers = within(supported as HTMLElement);
    expect(pointers.getByRole('link', { name: 'Om värmen (HD1)' })).toHaveAttribute(
      'href',
      'https://example.org/HD1',
    );
    expect(supported).toHaveTextContent('Iakttagelse: The sale is not decided. (SCB)');
  });

  it('says that it is written with AI, and links to the analysis (drafts FR4.3)', () => {
    show();
    const panel = screen.getByRole('region', { name: 'Skriven från en analys' });
    expect(within(panel).getByTestId('draft-panel-ai')).toHaveTextContent(
      'Skriven med hjälp av AI',
    );
    expect(within(panel).getByRole('link', { name: 'Till analysen' })).toHaveAttribute(
      'href',
      '/redaktion/analyser/n-1',
    );
    expect(screen.queryByTestId('draft-flag')).not.toBeInTheDocument();
  });

  it('says with which version of the attitudes to the parties it was written (attitudes FR4.2)', () => {
    show({ attitudes: { version: 3, savedAt: '2026-12-16T08:00:00Z' } });
    expect(screen.getByTestId('draft-attitudes')).toHaveTextContent(
      'Skriven med den hållning till partierna som sparades 16 december 2026 kl. 09:00 (version 3).',
    );
  });

  it('says when that version is not recorded, as for pieces from before (attitudes FR4.3)', () => {
    show();
    expect(screen.getByTestId('draft-attitudes')).toHaveTextContent(
      'Det är inte registrerat vilken version av hållningen till partierna',
    );
  });

  it('shows both versions when the source has changed, and marks the newest as reviewed (drafts FR6.2)', async () => {
    const article = makeEditorialArticle({ draft: makeWrittenDraft({ newestVersion: 'v2' }) });
    reviewDraft.mockImplementation(() => answered({ outcome: 'done', article }));
    show(CHANGED);
    expect(screen.getByTestId('draft-flag')).toHaveTextContent(
      'Skriven från version v1. Den nyaste är v2.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Markera som granskad' }));
    expect(reviewDraft).toHaveBeenCalledWith('a-1', 'v2');
    expect(onReviewed).toHaveBeenCalledWith(article);
    expect(await screen.findByRole('status')).toHaveTextContent('markerad som granskad');
    // The button is gone when the page has the answer: the keyboard stays in the panel (NFR5).
    expect(screen.getByRole('heading', { name: 'Skriven från en analys' })).toHaveFocus();
  });

  it('says when the analysis has been withdrawn (drafts FR4.6, FR6.1)', () => {
    show({ ...CHANGED, analysis: { id: 'n-1', sourceName: 'Riksdagsmonitor', withdrawn: true } });
    expect(screen.getByTestId('draft-flag')).toHaveTextContent(
      'Riksdagsmonitor har återkallat analysen.',
    );
  });

  it.each([
    [() => answered({ outcome: 'new_version' }), 'ännu en version av analysen'],
    [() => failed('network'), 'Det är osäkert om det sparades.'],
  ])('shows how it is now when the mark was not stored', async (result, text) => {
    reviewDraft.mockImplementation(result);
    show(CHANGED);
    await userEvent.click(screen.getByTestId('draft-review'));
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    expect(onReload).toHaveBeenCalledOnce();
    expect(onReviewed).not.toHaveBeenCalled();
  });
});
