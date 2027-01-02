import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  makeAnalysisSummary,
  makeArticleVersion,
  makeCorrection,
  makeEditorialArticle,
  makeEditorialContributor,
  makeLinkedAnalysis,
  makeListItem,
  makeRecord,
  makeReport,
  makeSubmission,
  makeTranslationLink,
  makeWrittenDraft,
} from '../test/editorialFactories';
import { answered, failed, renderAsEditor } from '../test/editorialRender';
import type { ArticleContent, EditorialArticle } from './model';

const resource = vi.hoisted(() => ({
  getEditorialArticle: vi.fn(),
  listArticleVersions: vi.fn(),
  listEditorialArticles: vi.fn(),
  listEditorialContributors: vi.fn(),
  saveArticle: vi.fn(),
  saveContributor: vi.fn(),
  publishArticle: vi.fn(),
  unpublishArticle: vi.fn(),
  discardChanges: vi.fn(),
  archiveArticle: vi.fn(),
  restoreArticle: vi.fn(),
  deleteArticle: vi.fn(),
  uploadImage: vi.fn(),
  listAnalyses: vi.fn(),
  listArticleAnalyses: vi.fn(),
  linkAnalysis: vi.fn(),
  handleWithdrawal: vi.fn(),
  reviewDraft: vi.fn(),
  getTranslation: vi.fn(),
  setTranslation: vi.fn(),
  removeTranslation: vi.fn(),
  getArticleDates: vi.fn(),
  getCorrections: vi.fn(),
  addReport: vi.fn(),
  decideReport: vi.fn(),
  publishCorrection: vi.fn(),
  withdrawCorrection: vi.fn(),
  // ClapsSection.test.tsx tests the rest.
  getClapsSetting: () =>
    Promise.resolve({ ok: true, data: { on: true, otherVersion: false } }),
}));
vi.mock('../resources/editorialResource', () => resource);
const access = vi.hoisted(() => ({
  decideOnText: vi.fn(),
  getRecords: vi.fn(),
  saveProfile: vi.fn(),
}));
vi.mock('../resources/accessResource', () => access);
const { ArticleEditPage } = await import('./ArticleEditPage');
const { lastListSearch } = await import('./paths');

interface Sent {
  id: string;
  revision: number | null;
  content: ArticleContent;
  slugProposed: boolean;
}
const sent = (nth = 0) => resource.saveArticle.mock.calls[nth]?.[0] as Sent;

/** Saves like the database: what was sent comes back, with the next revision. */
const saves = (overrides: Partial<EditorialArticle> = {}) =>
  resource.saveArticle.mockImplementation((request: Sent) =>
    answered({
      outcome: 'saved',
      article: makeEditorialArticle(
        { id: request.id, revision: (request.revision ?? 0) + 1, ...overrides },
        request.content,
      ),
    }),
  );

const openNew = () => renderAsEditor(<ArticleEditPage id="a-1" isNew />);
async function openStored(article = makeEditorialArticle()) {
  resource.getEditorialArticle.mockImplementation(() => answered(article));
  renderAsEditor(<ArticleEditPage id="a-1" isNew={false} />);
  await screen.findByTestId('edit-headline');
}
const save = () => userEvent.click(screen.getByTestId('save'));
const state = () => screen.getByTestId('save-state');

describe('writing an article (FR3)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    // Which sections are open is remembered on this computer (US-0613 FR3.4).
    window.localStorage.clear();
    lastListSearch.articles = '';
    resource.listArticleAnalyses.mockImplementation(() => answered([]));
    resource.getTranslation.mockImplementation(() => answered({ originals: [] }));
    resource.getArticleDates.mockImplementation(() => answered({}));
    resource.getCorrections.mockImplementation(() => answered({ reports: [], corrections: [] }));
    resource.listEditorialContributors.mockImplementation(() =>
      answered([
        makeEditorialContributor(),
        makeEditorialContributor({ id: 'c-2', name: 'Erik Lund' }),
      ]),
    );
    resource.listEditorialArticles.mockImplementation(() =>
      answered([
        makeListItem({ id: 'p-1', headline: 'Ute', state: 'published' }),
        makeListItem({ id: 'p-2', headline: 'Utkastet' }),
        makeListItem({ id: 'a-1', headline: 'Den här', state: 'published' }),
      ]),
    );
    saves();
  });

  it('saves a draft with only a headline, and never guesses a language (FR3.2, FR3.3)', async () => {
    openNew();
    expect(screen.getByLabelText('Språk')).toHaveDisplayValue('Välj språk');
    expect(state()).toHaveTextContent('Inte sparad än');
    await userEvent.type(screen.getByLabelText('Rubrik'), 'Är det här nytt?');
    expect(state()).toHaveTextContent('Ej sparade ändringar');
    await save();
    expect(sent()).toMatchObject({
      id: 'a-1',
      revision: null,
      slugProposed: true,
      content: {
        headline: 'Är det här nytt?',
        slug: 'ar-det-har-nytt',
        language: '',
        contributorId: '',
        sections: [],
      },
    });
    await waitFor(() => expect(state()).toHaveTextContent('Sparad'));
  });

  it('links analyses once the article is saved, without touching what is written (US-0710 FR6)', async () => {
    resource.listAnalyses.mockImplementation(() =>
      answered({ sources: [], analyses: [makeAnalysisSummary()], failures: [] }),
    );
    resource.linkAnalysis.mockImplementation(() =>
      answered({ outcome: 'done', analyses: [makeLinkedAnalysis()] }),
    );
    resource.getEditorialArticle.mockImplementation(() => answered(makeEditorialArticle()));
    openNew();
    await userEvent.type(screen.getByLabelText('Rubrik'), 'Ny');
    expect(screen.queryByTestId('analysis-links')).not.toBeInTheDocument();
    await save();
    await userEvent.click(await screen.findByTestId('section-sources-toggle'));
    await userEvent.click(await screen.findByTestId('add-link'));
    await userEvent.type(screen.getByLabelText('Rubrik'), 'are');
    await userEvent.click(await screen.findByTestId('choose-analysis'));
    expect(await screen.findByTestId('linked-analysis')).toBeInTheDocument();
    expect(resource.linkAnalysis).toHaveBeenCalledWith('a-1', 'n-1', true);
    expect(resource.saveArticle).toHaveBeenCalledOnce();
    expect(screen.getByLabelText('Rubrik')).toHaveValue('Nyare');
    expect(state()).toHaveTextContent('Ej sparade ändringar');
  });

  it('does not save without a headline, and leads to the field (FR3.3)', async () => {
    openNew();
    await save();
    expect(resource.saveArticle).not.toHaveBeenCalled();
    await userEvent.click(within(screen.getByRole('alert')).getByText('Rubrik saknas.'));
    expect(screen.getByLabelText('Rubrik')).toHaveFocus();
    expect(screen.getByLabelText('Rubrik')).toHaveAccessibleDescription(/Rubrik saknas\./);
  });

  it('can change every field (FR3.1)', async () => {
    const user = userEvent.setup();
    openNew();
    await screen.findByRole('option', { name: 'Erik Lund' });
    await user.type(screen.getByLabelText('Rubrik'), 'R');
    await user.type(screen.getByLabelText('Ingress'), 'I');
    await user.type(screen.getByLabelText('Text'), 'T');
    await user.selectOptions(screen.getByLabelText('Språk'), 'en');
    await user.selectOptions(screen.getByLabelText('Skribent'), 'c-2');
    await user.click(screen.getByLabelText('Debatt'));
    await user.click(screen.getByLabelText('EU'));
    await user.selectOptions(screen.getByLabelText('Format'), 'opposing_view');
    await user.selectOptions(screen.getByLabelText('Bevakningsområde'), 'europa');
    await user.type(screen.getByLabelText('Ämne'), 'Energi');
    await user.selectOptions(screen.getByLabelText('Ursprung'), 'contributor');
    const pair = screen.getByLabelText('Den andra sidan');
    // Only published and scheduled articles, and not the article itself.
    expect(
      within(pair)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Inget', 'Ute']);
    await user.selectOptions(pair, 'p-1');
    await user.clear(screen.getByLabelText('Adress'));
    await user.type(screen.getByLabelText('Adress'), 'egen-adress');
    await save();
    expect(sent()).toMatchObject({
      slugProposed: false,
      content: {
        headline: 'R',
        standfirst: 'I',
        body: 'T',
        language: 'en',
        contributorId: 'c-2',
        sections: ['eu', 'debatt'],
        format: 'opposing_view',
        coverageArea: 'europa',
        topic: 'Energi',
        origin: 'contributor',
        pairedArticleId: 'p-1',
        slug: 'egen-adress',
      },
    });
  });

  it('keeps an address of its own when the headline changes, and locks it after publication (FR3.4)', async () => {
    await openStored(makeEditorialArticle({ state: 'published', slugLocked: true }));
    expect(screen.getByLabelText('Adress')).toHaveAttribute('readonly');
    await userEvent.type(screen.getByLabelText('Rubrik'), ' till');
    expect(screen.getByLabelText('Adress')).toHaveValue('en-rubrik');
  });

  it('shows a protected label as text, and sends it back unchanged (FR3.5)', async () => {
    await openStored(makeEditorialArticle({}, { origin: 'sponsored' }));
    expect(screen.queryByLabelText('Ursprung')).not.toBeInTheDocument();
    expect(screen.getByTestId('edit-origin-protected')).toHaveTextContent(
      'Sponsrat. Den märkningen kan inte ändras här.',
    );
    await userEvent.type(screen.getByLabelText('Rubrik'), '!');
    await save();
    expect(sent().content.origin).toBe('sponsored');
  });

  it('keeps the text when saving fails, and tries again (FR3.7)', async () => {
    resource.saveArticle.mockImplementationOnce(() => failed('network'));
    await openStored();
    await userEvent.type(screen.getByLabelText('Rubrik'), '!');
    await save();
    expect(await screen.findByTestId('save-failed')).toHaveTextContent('Din text finns kvar här.');
    expect(state()).toHaveTextContent('Ej sparade ändringar');
    expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik!');
    await userEvent.click(screen.getByTestId('save-retry'));
    await waitFor(() => expect(state()).toHaveTextContent('Sparad'));
    expect(screen.queryByTestId('save-failed')).not.toBeInTheDocument();
  });

  it('keeps what is written while the text is being saved', async () => {
    let finish: (value: unknown) => void = () => undefined;
    resource.saveArticle.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    await openStored();
    await userEvent.type(screen.getByLabelText('Rubrik'), '!');
    await save();
    expect(state()).toHaveTextContent('Sparar…');
    await userEvent.type(screen.getByLabelText('Ingress'), 'Nytt');
    finish({
      ok: true,
      data: {
        outcome: 'saved',
        article: makeEditorialArticle({ revision: 2 }, { headline: 'En rubrik!' }),
      },
    });
    await waitFor(() => expect(state()).toHaveTextContent('Ej sparade ändringar'));
    expect(screen.getByLabelText('Ingress')).toHaveValue('Nytt');
    expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik!');
  });

  it('explains when somebody else has saved, and offers to copy or load (FR3.8)', async () => {
    const user = userEvent.setup();
    resource.saveArticle.mockImplementation(() =>
      answered({ outcome: 'conflict', changedAt: '2026-12-01T10:00:00Z', changedBy: 'Erik' }),
    );
    await openStored();
    await user.type(screen.getByLabelText('Rubrik'), '!');
    await user.click(screen.getByTestId('save'));
    const notice = await screen.findByTestId('conflict');
    expect(notice).toHaveTextContent('Erik ändrade artikeln 1 december 2026 kl. 11:00.');
    expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik!');

    await user.click(screen.getByTestId('conflict-copy'));
    expect(await navigator.clipboard.readText()).toBe('En rubrik!\n\nText.');
    expect(screen.getByTestId('conflict-copied')).toHaveTextContent('Din text är kopierad.');

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    resource.getEditorialArticle.mockImplementation(() =>
      answered(makeEditorialArticle({ revision: 5 }, { headline: 'Eriks rubrik' })),
    );
    await user.click(screen.getByTestId('conflict-load'));
    expect(await screen.findByLabelText('Rubrik')).toHaveValue('Eriks rubrik');
    expect(screen.queryByTestId('conflict')).not.toBeInTheDocument();
    confirm.mockRestore();
  });

  it.each([
    [{ outcome: 'slug_taken' }, 'Adress', 'Adressen används redan'],
    [
      { outcome: 'problems', problems: [{ field: 'topic', reason: 'too_long' }] },
      'Ämne',
      'för lång',
    ],
  ])('shows what the database refuses beside its field: %o', async (outcome, label, message) => {
    resource.saveArticle.mockImplementation(() => answered(outcome));
    await openStored();
    await userEvent.type(screen.getByLabelText('Rubrik'), '!');
    await save();
    await waitFor(() =>
      expect(screen.getByLabelText(label)).toHaveAccessibleDescription(
        expect.stringContaining(message),
      ),
    );
  });

  it('takes over the locked address when the article has become public meanwhile (FR3.4)', async () => {
    resource.saveArticle.mockImplementationOnce(() => answered({ outcome: 'slug_locked' }));
    await openStored(
      makeEditorialArticle({ state: 'scheduled', publishedAt: '2026-12-01T08:00:00Z' }),
    );
    await userEvent.type(screen.getByLabelText('Rubrik'), ' ny');
    resource.getEditorialArticle.mockImplementation(() =>
      answered(
        makeEditorialArticle({
          state: 'published',
          slugLocked: true,
          publishedAt: '2026-12-01T08:00:00Z',
        }),
      ),
    );
    await save();
    await waitFor(() => expect(screen.getByLabelText('Adress')).toHaveAttribute('readonly'));
    expect(screen.getByLabelText('Adress')).toHaveValue('en-rubrik');
    expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik ny');
    await save();
    expect(sent(1)).toMatchObject({ slugProposed: false, content: { slug: 'en-rubrik' } });
  });

  it('warns before the page is left with unsaved changes, and only then (FR3.6)', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const reload = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    await openStored();
    expect(reload()).toBe(false);
    await userEvent.type(screen.getByLabelText('Rubrik'), '!');
    expect(reload()).toBe(true);

    const link = document.body.appendChild(
      Object.assign(document.createElement('a'), { href: '/eu' }),
    );
    expect(fireEvent.click(link)).toBe(false);
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('inte är sparade'));
    link.remove();

    await save();
    await waitFor(() => expect(state()).toHaveTextContent('Sparad'));
    expect(reload()).toBe(false);
    confirm.mockRestore();
  });

  it('saves with Ctrl+S', async () => {
    await openStored();
    await userEvent.type(screen.getByLabelText('Rubrik'), '!');
    await userEvent.keyboard('{Control>}s{/Control}');
    expect(resource.saveArticle).toHaveBeenCalledOnce();
  });

  it('adds a contributor from here and chooses it (FR8.1)', async () => {
    resource.saveContributor.mockImplementation((request: { id: string }) =>
      answered({
        outcome: 'saved',
        contributor: makeEditorialContributor({ id: request.id, name: 'Ada Ny' }),
      }),
    );
    openNew();
    await userEvent.click(screen.getByTestId('add-contributor'));
    await userEvent.type(within(screen.getByRole('dialog')).getByLabelText('Namn'), 'Ada Ny');
    await userEvent.click(screen.getByTestId('contributor-save'));
    await waitFor(() => expect(screen.getByLabelText('Skribent')).toHaveDisplayValue('Ada Ny'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('previews what is written, also unsaved, and goes back to it (FR6.1)', async () => {
    await openStored();
    await userEvent.type(screen.getByLabelText('Rubrik'), ' osparad');
    await userEvent.click(screen.getByTestId('preview'));
    expect(screen.getByTestId('article-headline')).toHaveTextContent('En rubrik osparad');
    expect(screen.getByTestId('edit-headline')).not.toBeVisible();
    await userEvent.click(screen.getByTestId('preview-back'));
    expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik osparad');
    expect(screen.getByTestId('preview')).toHaveFocus();
  });

  it('shows an external analysis to read, and saves only the choices around it (review FR4.3, FR4.6)', async () => {
    resource.getEditorialArticle.mockImplementation(() =>
      answered(
        makeEditorialArticle(
          { analysis: { id: 'n-1', version: 'v', sourceName: 'Riksdagsmonitor' } },
          {
            origin: 'external_analysis',
            contributorId: '',
            body: '## Vad som hände\n\n| A |\n|---|\n| 1 |',
          },
        ),
      ),
    );
    renderAsEditor(<ArticleEditPage id="a-1" isNew={false} />);
    const received = within(await screen.findByTestId('received-text'));
    expect(received.getByText(/togs emot från Riksdagsmonitor/)).toBeInTheDocument();
    expect(received.getByRole('heading', { name: 'Vad som hände' })).toBeInTheDocument();
    expect(received.getByRole('table')).toBeInTheDocument();
    expect(received.getByRole('link', { name: 'Till analysen och beslutet' })).toHaveAttribute(
      'href',
      '/redaktion/analyser/n-1',
    );
    expect(received.queryByRole('textbox')).not.toBeInTheDocument();
    for (const label of ['Rubrik', 'Språk', 'Skribent', 'Format']) {
      expect(screen.queryByLabelText(label)).not.toBeInTheDocument();
    }
    await userEvent.click(screen.getByRole('checkbox', { name: 'Debatt' }));
    await save();
    expect(sent().content.sections).toContain('debatt');
    expect(state()).not.toHaveTextContent('Ej sparade');
  });

  it('shows what the job wrote as such, with format and label locked, and a review keeps what is written (drafts FR4.3, FR5.3, FR6.2)', async () => {
    const written = makeEditorialArticle(
      { draft: makeWrittenDraft({ flagged: true, newestVersion: 'v2' }) },
      { format: 'analysis' },
    );
    await openStored(written);
    expect(screen.getByTestId('article-record')).toHaveTextContent(
      /av Anna Skriven med hjälp av AI/,
    );
    expect(screen.queryByLabelText('Format')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Ursprung')).not.toBeInTheDocument();
    expect(screen.getByTestId('edit-format-protected')).toHaveTextContent('Analys.');
    expect(screen.getByTestId('edit-origin-protected')).toHaveTextContent('Redaktionellt.');

    await userEvent.type(screen.getByLabelText('Rubrik'), ' osparad');
    resource.reviewDraft.mockImplementation(() =>
      answered({ outcome: 'done', article: { ...written, draft: makeWrittenDraft() } }),
    );
    await userEvent.click(screen.getByTestId('section-ai-toggle'));
    await userEvent.click(screen.getByTestId('draft-review'));
    await waitFor(() => expect(screen.queryByTestId('draft-flag')).not.toBeInTheDocument());
    expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik osparad');
  });

  it('learns that the sources have changed without touching what is written (review FR6.2)', async () => {
    const stored = makeEditorialArticle({
      state: 'published',
      publishedAt: '2026-12-01T07:00:00Z',
    });
    resource.listArticleAnalyses.mockImplementation(() => answered([makeLinkedAnalysis()]));
    resource.linkAnalysis.mockImplementation(() => answered({ outcome: 'done', analyses: [] }));
    await openStored(stored);
    await userEvent.type(screen.getByLabelText('Rubrik'), ' osparad');
    resource.getEditorialArticle.mockImplementation(() =>
      answered({ ...stored, sourcesChanged: true }),
    );
    await userEvent.click(screen.getByTestId('section-sources-toggle'));
    await userEvent.click(await screen.findByTestId('remove-link'));
    expect(await screen.findByTestId('sources-changed')).toBeInTheDocument();
    expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik osparad');
  });

  it('says when the article does not exist or cannot be loaded', async () => {
    resource.getEditorialArticle.mockImplementationOnce(() => failed('network'));
    renderAsEditor(<ArticleEditPage id="a-1" isNew={false} />);
    resource.getEditorialArticle.mockImplementation(() => answered(null));
    access.getRecords.mockImplementation(() => answered(null));
    await userEvent.click(await screen.findByTestId('load-retry'));
    expect(await screen.findByTestId('article-not-found')).toHaveTextContent(
      'Artikeln finns inte.',
    );
  });

  describe('the side column (US-0613 FR3)', () => {
    const before = (first: HTMLElement, second: HTMLElement) =>
      Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

    it('has Publishing first with Save and Preview, the sections, and archive apart at the bottom (FR3.2, FR3.5, FR3.6)', async () => {
      await openStored(makeEditorialArticle({ draft: makeWrittenDraft() }));
      const publishing = screen.getByTestId('publish-panel');
      expect(within(publishing).getByTestId('save')).toBeInTheDocument();
      expect(within(publishing).getByTestId('preview')).toBeInTheDocument();
      expect(within(publishing).getByTestId('publish-now')).toBeInTheDocument();
      const order = [
        publishing,
        screen.getByTestId('section-details'),
        screen.getByTestId('section-ai'),
        screen.getByTestId('section-sources'),
        screen.getByTestId('section-history'),
        screen.getByTestId('archive-section'),
      ];
      order.slice(1).forEach((next, index) => {
        const previous = order[index];
        expect(previous && before(previous, next)).toBe(true);
      });
      // Publishing cannot be closed.
      expect(within(publishing).queryByRole('button', { expanded: false })).toBeNull();
    });

    it('starts AI draft and Source analysis closed, each with a line that says what is inside (FR3.3)', async () => {
      resource.listArticleAnalyses.mockImplementation(() =>
        answered([makeLinkedAnalysis(), makeLinkedAnalysis({ id: 'n-2', flagged: true })]),
      );
      await openStored(makeEditorialArticle({ draft: makeWrittenDraft() }));
      const ai = screen.getByRole('button', { name: /AI-utkast/ });
      expect(ai).toHaveAttribute('aria-expanded', 'false');
      expect(ai).toHaveTextContent('Skrivet med AI från Riksdagsmonitor, ej granskat');
      expect(screen.getByTestId('draft-panel')).not.toBeVisible();
      const sources = screen.getByRole('button', { name: /Källanalys/ });
      expect(sources).toHaveAttribute('aria-expanded', 'false');
      expect(await screen.findByTestId('section-sources-summary')).toHaveTextContent(
        'Analyser: 2, flaggade: 1',
      );
      expect(screen.getByRole('button', { name: /Detaljer/ })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
      expect(screen.getByTestId('section-details-summary')).toHaveTextContent(
        'Ledare · Svenska · Bart Ketling',
      );
    });

    it('opens and closes a section, and remembers it for the next article (FR3.4)', async () => {
      await openStored(makeEditorialArticle({ draft: makeWrittenDraft() }));
      await userEvent.click(screen.getByTestId('section-ai-toggle'));
      expect(screen.getByTestId('section-ai-toggle')).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByTestId('draft-panel')).toBeVisible();
      await userEvent.click(screen.getByTestId('section-details-toggle'));
      expect(screen.getByLabelText('Ämne')).not.toBeVisible();
      expect(window.localStorage.getItem('torgny.editor.section.ai')).toBe('open');
      expect(window.localStorage.getItem('torgny.editor.section.details')).toBe('closed');
    });

    it('uses what was remembered on the next article (FR3.4)', async () => {
      window.localStorage.setItem('torgny.editor.section.ai', 'open');
      await openStored(makeEditorialArticle({ draft: makeWrittenDraft() }));
      expect(screen.getByTestId('section-ai-toggle')).toHaveAttribute('aria-expanded', 'true');
    });

    it('still opens and closes when this computer stores nothing (FR3.4)', async () => {
      const blocked = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('blocked');
      });
      const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('full');
      });
      await openStored(makeEditorialArticle({ draft: makeWrittenDraft() }));
      const toggle = screen.getByTestId('section-ai-toggle');
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await userEvent.click(toggle);
      expect(toggle).toHaveAttribute('aria-expanded', 'true');
      blocked.mockRestore();
      full.mockRestore();
    });

    it('opens a closed section when a problem points into it', async () => {
      window.localStorage.setItem('torgny.editor.section.details', 'closed');
      resource.saveArticle.mockImplementation(() =>
        answered({ outcome: 'problems', problems: [{ field: 'topic', reason: 'too_long' }] }),
      );
      await openStored();
      expect(screen.getByTestId('section-details-toggle')).toHaveAttribute(
        'aria-expanded',
        'false',
      );
      await userEvent.type(screen.getByLabelText('Rubrik'), '!');
      await save();
      await waitFor(() =>
        expect(screen.getByTestId('section-details-toggle')).toHaveAttribute(
          'aria-expanded',
          'true',
        ),
      );
      expect(screen.getByLabelText('Ämne')).toBeVisible();
    });

    it('leads back to the list as it was left, search and filters included (FR1.4)', async () => {
      lastListSearch.articles = '?q=eu&status=draft';
      await openStored();
      expect(screen.getByTestId('to-list')).toHaveAttribute('href', '/redaktion?q=eu&status=draft');
      expect(screen.getByTestId('to-list')).toHaveAccessibleName('Till artiklarna');
    });
  });

  describe('the language versions (US-0103)', () => {
    const linked = (overrides: Parameters<typeof makeTranslationLink>[0] = {}) => ({
      link: makeTranslationLink(overrides),
      originals: [],
    });
    const summary = () => screen.findByTestId('section-translation-summary');

    it('says what the article is, and looks again after a save (FR1.3, FR2.3)', async () => {
      resource.getTranslation.mockImplementation(() => answered(linked()));
      await openStored();
      expect(await summary()).toHaveTextContent(/^Översättning, maskinöversatt$/);
      resource.getTranslation.mockImplementation(() =>
        answered(linked({ translationChanged: true })),
      );
      await userEvent.type(screen.getByLabelText('Rubrik'), '!');
      expect(resource.getTranslation).toHaveBeenCalledOnce();
      await save();
      await waitFor(() =>
        expect(screen.getByTestId('section-translation-summary')).toHaveTextContent(
          'Översättning, maskinöversatt · Texten har ändrats sedan märkningen',
        ),
      );
    });

    it('links without touching what is written (FR1.5)', async () => {
      resource.getTranslation.mockImplementation(() =>
        answered({ originals: [{ id: 'a-2', headline: 'Värmen', state: 'published' }] }),
      );
      resource.setTranslation.mockImplementation(() =>
        answered({ outcome: 'done', overview: linked() }),
      );
      await openStored();
      await userEvent.type(screen.getByLabelText('Rubrik'), ' osparad');
      await userEvent.click(screen.getByTestId('section-translation-toggle'));
      await userEvent.selectOptions(await screen.findByTestId('translation-original'), 'a-2');
      await userEvent.selectOptions(screen.getByTestId('translation-mark'), 'machine');
      await userEvent.click(screen.getByTestId('translation-connect'));
      expect(await summary()).toHaveTextContent('Översättning, maskinöversatt');
      expect(resource.saveArticle).not.toHaveBeenCalled();
      expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik osparad');
      expect(state()).toHaveTextContent('Ej sparade ändringar');
    });

    it('locks the language and says why (FR1.6)', async () => {
      resource.getTranslation.mockImplementation(() => answered(linked()));
      await openStored();
      await summary();
      const language = screen.getByLabelText('Språk');
      expect(
        within(language)
          .getAllByRole('option')
          .map((option) => option.textContent),
      ).toEqual(['Svenska']);
      expect(language).toHaveAccessibleDescription(/Låst så länge artikeln är kopplad/);
    });

    it('does not save another language from an earlier version, and leaves the way back (FR1.6, FR5.1)', async () => {
      resource.getTranslation.mockImplementation(() => answered(linked()));
      resource.listArticleVersions.mockImplementation(() =>
        answered([
          makeArticleVersion({ id: 2, action: 'changes_published' }),
          makeArticleVersion({ id: 1 }, { language: 'en' }),
        ]),
      );
      await openStored(makeEditorialArticle({ state: 'published', slugLocked: true }));
      await summary();
      await userEvent.click(screen.getByTestId('versions-open'));
      await userEvent.selectOptions(await screen.findByTestId('version-choice'), '1');
      await userEvent.click(screen.getByTestId('version-restore'));
      expect(screen.getByLabelText('Språk')).toHaveDisplayValue('Engelska');
      await save();
      expect(resource.saveArticle).not.toHaveBeenCalled();
      expect(screen.getByTestId('problem-language')).toHaveTextContent(
        'Språket kan inte bytas så länge artikeln är kopplad',
      );
      await userEvent.selectOptions(screen.getByLabelText('Språk'), 'Svenska');
      expect(screen.queryByTestId('problem-language')).not.toBeInTheDocument();
    });

    it('says why the database refused the language when somebody else has linked it (FR1.6)', async () => {
      await openStored();
      await summary();
      await userEvent.selectOptions(screen.getByLabelText('Språk'), 'Engelska');
      resource.saveArticle.mockImplementation(() => failed('invalid'));
      resource.getTranslation.mockImplementation(() => answered(linked()));
      await save();
      expect(await screen.findByTestId('problem-language')).toBeInTheDocument();
      expect(screen.queryByTestId('save-failed')).not.toBeInTheDocument();
      expect(screen.getByTestId('section-translation-summary')).toHaveTextContent('Översättning');
    });

    it('shows in the preview that it is a translation (FR3.2)', async () => {
      vi.stubGlobal('scrollTo', vi.fn());
      resource.getTranslation.mockImplementation(() => answered(linked()));
      await openStored();
      await summary();
      await userEvent.click(screen.getByTestId('preview'));
      expect(screen.getByTestId('article-translation-mark')).toHaveTextContent(
        'maskinöversättning',
      );
      vi.unstubAllGlobals();
    });

    it('is not there for an external analysis (FR1.2)', async () => {
      const analysis = { id: 'n-1', version: 'v', sourceName: 'Riksdagsmonitor' };
      resource.getEditorialArticle.mockImplementation(() =>
        answered(makeEditorialArticle({ analysis }, { origin: 'external_analysis' })),
      );
      renderAsEditor(<ArticleEditPage id="a-1" isNew={false} />);
      await screen.findByTestId('received-text');
      expect(screen.queryByTestId('section-translation')).not.toBeInTheDocument();
      expect(resource.getTranslation).not.toHaveBeenCalled();
    });

    it('is not there for an article that is not saved (FR1.1)', () => {
      openNew();
      expect(screen.queryByTestId('section-translation')).not.toBeInTheDocument();
      expect(resource.getTranslation).not.toHaveBeenCalled();
    });
  });

  describe('when it was first published and last updated (US-0108)', () => {
    it('previews it as readers see it, and gets it again with every revision (FR4.3)', async () => {
      vi.stubGlobal('scrollTo', vi.fn());
      await openStored(
        makeEditorialArticle({ state: 'published', publishedAt: '2026-12-01T08:00:00Z' }),
      );
      await waitFor(() => expect(resource.getArticleDates).toHaveBeenCalledTimes(1));
      resource.getArticleDates.mockImplementation(() =>
        answered({ changedAt: '2026-12-08T08:00:00Z' }),
      );
      await userEvent.type(screen.getByTestId('edit-headline'), '!');
      await save();
      await waitFor(() => expect(resource.getArticleDates).toHaveBeenCalledTimes(2));
      expect(resource.getArticleDates).toHaveBeenLastCalledWith('a-1');
      await userEvent.click(screen.getByTestId('preview'));
      expect(await screen.findByTestId('article-updated')).toHaveTextContent(
        'Uppdaterad 8 december 2026',
      );
      vi.unstubAllGlobals();
    });

    it('is not asked for before the article is saved', () => {
      openNew();
      expect(resource.getArticleDates).not.toHaveBeenCalled();
    });
  });

  describe('reports and corrections (US-0607)', () => {
    it('sums them up, and previews only the corrections that readers see (FR4.6, FR5.1)', async () => {
      vi.stubGlobal('scrollTo', vi.fn());
      const withdrawn = { by: 'Erik', at: '2026-12-22T08:00:00Z', note: 'Fel.' };
      resource.getCorrections.mockImplementation(() =>
        answered({
          reports: [makeReport(), makeReport({ id: 'r-2', open: false })],
          corrections: [
            makeCorrection(),
            makeCorrection({ id: 'k-2', whatChanged: 'Borta.', withdrawn }),
          ],
        }),
      );
      await openStored(makeEditorialArticle({ state: 'published' }));
      expect(await screen.findByTestId('section-corrections-summary')).toHaveTextContent(
        'Öppna anmälningar: 1, rättelser som läsarna ser: 1',
      );
      await userEvent.click(screen.getByTestId('preview'));
      expect(screen.getByTestId('article-correction')).toHaveTextContent('Siffran är 12 procent.');
      vi.unstubAllGlobals();
    });

    it('is there for an external analysis, and warns before a written report is left (FR2.1, NFR5)', async () => {
      const analysis = { id: 'n-1', version: 'v', sourceName: 'Riksdagsmonitor' };
      resource.getEditorialArticle.mockImplementation(() =>
        answered(makeEditorialArticle({ analysis }, { origin: 'external_analysis' })),
      );
      renderAsEditor(<ArticleEditPage id="a-1" isNew={false} />);
      await userEvent.click(await screen.findByTestId('section-corrections-toggle'));
      const leaving = () => {
        const event = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(event);
        return event.defaultPrevented;
      };
      expect(leaving()).toBe(false);
      await userEvent.type(screen.getByTestId('report-summary'), 'Fel.');
      expect(leaving()).toBe(true);
      expect(resource.getCorrections).toHaveBeenCalledWith('a-1');
    });

    it('is not there for an article that is not saved', () => {
      openNew();
      expect(screen.queryByTestId('section-corrections')).not.toBeInTheDocument();
      expect(resource.getCorrections).not.toHaveBeenCalled();
    });
  });

  describe('putting an earlier version back (US-0609)', () => {
    const published = (content: Partial<ArticleContent> = {}) =>
      makeEditorialArticle({ revision: 4, state: 'published', slugLocked: true }, content);
    const older = makeArticleVersion(
      { id: 1 },
      { headline: 'Förr', slug: 'forr', contributorId: 'c-9' },
    );
    const newest = makeArticleVersion({ id: 2, action: 'changes_published' });
    beforeEach(() => {
      resource.listArticleVersions.mockImplementation(() => answered([newest, older]));
    });
    const compare = async () => {
      await userEvent.click(screen.getByTestId('versions-open'));
      await userEvent.selectOptions(await screen.findByTestId('version-choice'), '1');
    };
    const putBack = () => userEvent.click(screen.getByTestId('version-restore'));
    const confirm = () => within(screen.getByTestId('confirm-dialog'));

    it('puts it in the form unsaved without asking when nothing is at risk, and saves it as usual (FR3.1, FR3.3, FR3.4, FR3.6)', async () => {
      await openStored(published());
      await screen.findByRole('option', { name: 'Erik Lund' });
      await compare();
      await putBack();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Rubrik')).toHaveValue('Förr');
      expect(screen.getByLabelText('Adress')).toHaveValue('en-rubrik');
      expect(screen.getByLabelText('Skribent')).toHaveValue('');
      expect(state()).toHaveTextContent('Ej sparade ändringar');
      expect(resource.saveArticle).not.toHaveBeenCalled();
      const notice = screen.getByTestId('version-restored');
      expect(notice).toHaveTextContent('Den är inte sparad än.');
      expect(notice).toHaveTextContent('Ändras inte av en tidigare version: Adress.');
      expect(notice).toHaveTextContent(
        'Lämnat tomt, eftersom det gamla valet inte finns kvar: Skribent.',
      );
      expect(notice.parentElement).toHaveFocus();

      await save();
      expect(sent()).toMatchObject({ revision: 4, content: { headline: 'Förr' } });
      await waitFor(() => expect(state()).toHaveTextContent('Sparad'));
      expect(screen.queryByTestId('version-restored')).not.toBeInTheDocument();
    });

    it('compares with unsaved text, asks before it is replaced, and changes nothing when cancelled (FR2.1, FR3.2)', async () => {
      await openStored(published());
      await userEvent.type(screen.getByLabelText('Rubrik'), ' osparad');
      await compare();
      expect(screen.getByTestId('version-text')).toHaveTextContent('osparad');
      await putBack();
      expect(screen.getByTestId('confirm-dialog')).toHaveTextContent('ingen kopia av dem sparas');
      await userEvent.click(confirm().getByRole('button', { name: 'Avbryt' }));
      await userEvent.click(screen.getByTestId('versions-close'));
      expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik osparad');
      expect(screen.getByLabelText('Skribent')).toHaveValue('c-1');
      expect(screen.queryByTestId('version-restored')).not.toBeInTheDocument();
      expect(screen.getByTestId('versions-open')).toHaveFocus();

      await compare();
      await putBack();
      await userEvent.click(confirm().getByTestId('confirm-ok'));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Rubrik')).toHaveValue('Förr');
    });

    it('also asks when saved changes are not in any version, such as after the article was taken down (FR3.2)', async () => {
      await openStored(makeEditorialArticle({ slugLocked: true }, { body: 'Bara sparad.' }));
      await compare();
      await putBack();
      expect(screen.getByTestId('confirm-dialog')).toBeInTheDocument();
      expect(screen.getByLabelText('Text')).toHaveValue('Bara sparad.');
    });

    it('keeps the address when the restored headline is changed (FR3.3)', async () => {
      await openStored(makeEditorialArticle());
      await compare();
      await putBack();
      await userEvent.type(screen.getByLabelText('Rubrik'), ' igen');
      expect(screen.getByLabelText('Adress')).toHaveValue('en-rubrik');
      await save();
      expect(sent()).toMatchObject({ slugProposed: false, content: { slug: 'en-rubrik' } });
    });

    it('is still refused when somebody else has saved, and keeps the restored text (FR3.6)', async () => {
      resource.saveArticle.mockImplementation(() =>
        answered({ outcome: 'conflict', changedAt: '2026-12-01T10:00:00Z', changedBy: 'Erik' }),
      );
      await openStored(published());
      await compare();
      await putBack();
      await save();
      expect(await screen.findByTestId('conflict')).toBeInTheDocument();
      expect(screen.getByLabelText('Rubrik')).toHaveValue('Förr');
      expect(screen.getByTestId('version-restored')).toBeInTheDocument();
    });

    it('waits for a save that is on its way, so that two texts are never mixed', async () => {
      let finish: (value: unknown) => void = () => undefined;
      resource.saveArticle.mockImplementationOnce(
        () => new Promise((resolve) => (finish = resolve)),
      );
      await openStored(published());
      await userEvent.type(screen.getByLabelText('Rubrik'), '!');
      await save();
      await compare();
      expect(screen.getByTestId('version-restore')).toBeDisabled();
      finish({
        ok: true,
        data: { outcome: 'saved', article: published({ headline: 'En rubrik!' }) },
      });
      await waitFor(() => expect(screen.getByTestId('version-restore')).toBeEnabled());
      await putBack();
      await userEvent.click(confirm().getByTestId('confirm-ok'));
      expect(screen.getByLabelText('Rubrik')).toHaveValue('Förr');
      expect(state()).toHaveTextContent('Ej sparade ändringar');
    });

    it('keeps the form when the versions cannot be fetched (FR4.1)', async () => {
      resource.listArticleVersions.mockImplementation(() => failed('network'));
      await openStored(published());
      await userEvent.type(screen.getByLabelText('Rubrik'), '!');
      await userEvent.click(screen.getByTestId('versions-open'));
      expect(await screen.findByTestId('load-error')).toBeInTheDocument();
      await userEvent.click(screen.getByTestId('versions-close'));
      expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik!');
    });
  });

  describe('an archived article (US-0612)', () => {
    const archived = (overrides: Partial<EditorialArticle> = {}) =>
      makeEditorialArticle({ revision: 5, archived: true, ...overrides });

    it('is read-only, without save or publish, and can be restored (FR2.2, FR2.3)', async () => {
      await openStored(archived());
      expect(screen.getByTestId('archived-banner')).toHaveTextContent('Artikeln är arkiverad.');
      expect(screen.getByLabelText('Rubrik')).toBeDisabled();
      expect(screen.queryByTestId('save')).toBeNull();
      expect(screen.queryByTestId('publish-panel')).toBeNull();
      expect(screen.queryByTestId('article-delete')).toBeNull();
      expect(screen.queryByTestId('section-claps')).toBeNull();

      resource.restoreArticle.mockImplementation(() =>
        answered({ outcome: 'done', article: makeEditorialArticle({ revision: 6 }) }),
      );
      await userEvent.click(screen.getByTestId('article-restore'));
      const dialog = screen.getByTestId('confirm-dialog');
      expect(dialog).toHaveTextContent('Artikeln blir ett opublicerat utkast med samma adress.');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Återställ' }));

      expect(resource.restoreArticle).toHaveBeenCalledWith('a-1', 5, '');
      await waitFor(() => expect(screen.queryByTestId('archived-banner')).toBeNull());
      expect(screen.getByLabelText('Rubrik')).toBeEnabled();
      expect(screen.getByTestId('save')).toBeInTheDocument();
    });

    it('offers permanent delete to an administrator only, and asks first, naming the headline (FR3.3, FR4.2)', async () => {
      resource.listEditorialArticles.mockImplementation(() => answered([]));
      resource.deleteArticle.mockImplementation(() =>
        answered({ outcome: 'done', imagesLeft: true }),
      );
      resource.getEditorialArticle.mockImplementation(() =>
        answered(archived({ mayDelete: true })),
      );
      const { ArticleListPage } = await import('./ArticleListPage');
      renderAsEditor(
        <Routes>
          <Route
            path="/redaktion/artiklar/a-1"
            element={<ArticleEditPage id="a-1" isNew={false} />}
          />
          <Route path="/redaktion" element={<ArticleListPage />} />
        </Routes>,
        { path: '/redaktion/artiklar/a-1' },
      );

      await userEvent.click(await screen.findByTestId('article-delete'));
      const dialog = screen.getByTestId('confirm-dialog');
      expect(dialog).toHaveTextContent('”En rubrik” raderas för alltid');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Avbryt' }));
      expect(resource.deleteArticle).not.toHaveBeenCalled();

      await userEvent.click(screen.getByTestId('article-delete'));
      const asked = screen.getByTestId('confirm-dialog');
      await userEvent.type(within(asked).getByLabelText('Anledning (frivillig)'), 'Felpublicerad');
      await userEvent.click(within(asked).getByRole('button', { name: 'Radera permanent' }));
      expect(resource.deleteArticle).toHaveBeenCalledWith('a-1', 5, 'Felpublicerad', undefined);
      // Back at the list, which says that some images are left (NFR2).
      expect(await screen.findByTestId('list-deleted')).toHaveTextContent(
        'några bilder kunde inte tas bort',
      );
    });

    it('says so when the database refuses the delete (FR4.1)', async () => {
      resource.deleteArticle.mockImplementation(() => answered({ outcome: 'not_allowed' }));
      await openStored(archived({ mayDelete: true }));
      await userEvent.click(screen.getByTestId('article-delete'));
      await userEvent.click(
        within(screen.getByTestId('confirm-dialog')).getByRole('button', {
          name: 'Radera permanent',
        }),
      );
      expect(await screen.findByTestId('delete-message')).toHaveTextContent(
        'Bara en administratör kan radera artiklar permanent.',
      );
      expect(screen.getByTestId('archived-panel')).toBeInTheDocument();
    });
  });
});

describe("a contributor's text (US-0201)", () => {
  const profile = makeEditorialContributor({ id: 'c-9', name: 'Nils Prov', free: false });
  /** Saved by nobody but the contributor, with a comment from an earlier round. */
  const text = (submission = {}, overrides: Partial<EditorialArticle> = {}) =>
    makeEditorialArticle(
      {
        createdBy: undefined,
        savedBy: undefined,
        submission: makeSubmission(submission),
        ...overrides,
      },
      { contributorId: 'c-9', origin: 'contributor', format: 'column' },
    );
  const Place = () => <p data-testid="place">{JSON.stringify(useLocation())}</p>;
  const onDecided = vi.fn();
  async function open(article = text()) {
    resource.getEditorialArticle.mockImplementation(() => answered(article));
    renderAsEditor(
      <Routes>
        <Route path="/redaktion/inkommet" element={<Place />} />
        <Route
          path="*"
          element={<ArticleEditPage id="a-1" isNew={false} fromInbox onDecided={onDecided} />}
        />
      </Routes>,
      { path: '/redaktion/inkommet/a-1' },
    );
    await screen.findByTestId('edit-headline');
  }
  const press = (testId: string) => userEvent.click(screen.getByTestId(testId));
  const type = (words: string) => userEvent.type(screen.getByLabelText('Rubrik'), words);
  async function decide(kind: 'return' | 'decline', comment = 'Skriv om början.') {
    await press(`submission-${kind}`);
    if (comment) await userEvent.type(screen.getByTestId('decision-comment'), comment);
    await press('decision-send');
  }

  beforeEach(() => {
    vi.resetAllMocks();
    window.localStorage.clear();
    resource.getArticleDates.mockImplementation(() => answered({}));
    resource.getTranslation.mockImplementation(() => answered({ originals: [] }));
    resource.getCorrections.mockImplementation(() => answered({ reports: [], corrections: [] }));
    resource.listArticleAnalyses.mockImplementation(() => answered([]));
    resource.listEditorialContributors.mockImplementation(() => answered([profile]));
    access.decideOnText.mockImplementation(() => answered({ outcome: 'done' }));
  });

  it('is the ordinary page, with who wrote it, and without what does not apply (ID R-03)', async () => {
    await open();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Inskickad text');
    expect(screen.getByTestId('submission-panel')).toHaveTextContent('Från Nils Prov, inskickad');
    expect(screen.getByTestId('submission-panel')).toHaveTextContent('Föreslår: Krönika');
    expect(screen.getByTestId('article-record')).toHaveTextContent('Nils Prov');
    expect(screen.getByTestId('edit-contributor-protected')).toHaveTextContent('Nils Prov');
    expect(screen.getByTestId('edit-origin-protected')).toHaveTextContent('kan inte ändras');
    expect(screen.getByTestId('to-inbox')).toHaveAttribute('href', '/redaktion/inkommet');
    for (const hidden of [
      'section-sources',
      'section-translation',
      'section-corrections',
      'section-claps',
      'archive-section',
      'edit-contributor',
    ])
      expect(screen.queryByTestId(hidden)).not.toBeInTheDocument();
    expect(resource.getTranslation).not.toHaveBeenCalled();
    expect(resource.getCorrections).not.toHaveBeenCalled();
    expect(resource.listArticleAnalyses).not.toHaveBeenCalled();
  });

  it('can be translated, corrected, taken down and archived when it is accepted (after BR3)', async () => {
    await open(
      text(
        { state: 'accepted' },
        { state: 'published', publishedAt: '2026-12-30T10:00:00Z', slugLocked: true },
      ),
    );
    expect(screen.getByTestId('section-translation')).toBeInTheDocument();
    expect(screen.getByTestId('section-corrections')).toBeInTheDocument();
    expect(screen.getByTestId('archive-section')).toBeInTheDocument();
    expect(screen.getByTestId('publish-unpublish')).toBeInTheDocument();
    for (const hidden of ['section-sources', 'submission-return', 'held-note'])
      expect(screen.queryByTestId(hidden)).not.toBeInTheDocument();
  });

  describe('after it has been taken down (US5.4)', () => {
    const at = '2026-12-30T10:00:00Z';
    const accepted = () =>
      text({ state: 'accepted' }, { state: 'published', publishedAt: at, slugLocked: true });
    const held = (
      kind: 'taken_down' | 'time_cancelled' = 'taken_down',
      overrides: Partial<EditorialArticle> = {},
    ) =>
      text(
        {
          state: 'draft',
          contributorState: 'unchanged',
          records: [makeRecord(), makeRecord({ id: 3, kind, by: 'Anna', own: true, at })],
        },
        { revision: 2, ...overrides },
      );
    const working = { outcome: 'state_changed', contributorState: 'working' };

    it('shows the public text, and says who has it, where the keyboard is (after NFR5.9)', async () => {
      resource.unpublishArticle.mockImplementation(() =>
        answered({ outcome: 'done', article: held(), wasPublic: true }),
      );
      await open(accepted());
      await type(' som inte publicerades');
      await press('publish-unpublish');
      expect(screen.getByTestId('confirm-dialog')).toHaveTextContent('tas bort');
      await press('confirm-ok');
      const note = await screen.findByTestId('held-note');
      expect(note).toHaveTextContent('Texten är avpublicerad och ligger som utkast hos Nils Prov.');
      expect(note).toHaveTextContent('tills Nils Prov har sparat en ändring');
      expect(note).toHaveTextContent('Nils Prov ser det du sparar.');
      expect(note).toHaveFocus();
      expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik');
      expect(screen.getByLabelText('Rubrik')).toBeEnabled();
      expect(screen.getByTestId('publish-now')).toHaveTextContent('Publicera igen');
      expect(screen.queryByTestId('submission-return')).not.toBeInTheDocument();
    });

    it('says that a time was removed, and does not take the keyboard when the page opens', async () => {
      await open(held('time_cancelled'));
      const note = screen.getByTestId('held-note');
      expect(note).toHaveTextContent('Tiden är borttagen, och texten ligger som utkast');
      expect(note).not.toHaveFocus();
    });

    it('shows its own taking down whose answer was lost, without what was not published', async () => {
      resource.unpublishArticle.mockImplementation(() => failed('network'));
      await open(accepted());
      await type(' till');
      resource.getEditorialArticle.mockImplementation(() => answered(held()));
      await press('publish-unpublish');
      await press('confirm-ok');
      expect(await screen.findByTestId('own-decision')).toHaveTextContent(
        'Anna avpublicerade texten',
      );
      expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik');
    });

    it('says when the contributor has gone on with it, and keeps what is written (after BR4.3)', async () => {
      await open(held());
      resource.saveArticle.mockImplementation(() => answered(working));
      await type(' till');
      await press('save');
      const notice = await screen.findByTestId('somebody-first');
      expect(notice).toHaveTextContent('Ditt beslut gäller inte');
      expect(notice).toHaveTextContent('Nils Prov har sparat en ändring i texten.');
      expect(within(notice).getByText('Kopiera det som inte sparades')).toBeInTheDocument();
      expect(screen.queryByTestId('first-load')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik till');
    });

    it.each(['taken_down', 'time_cancelled'] as const)(
      'offers the newer version when another editor did it: %s',
      async (kind) => {
        await open(accepted());
        const record = makeRecord({ id: 3, kind, by: 'Bo', at });
        resource.saveArticle.mockImplementation(() =>
          answered({ outcome: 'state_changed', contributorState: 'unchanged', record }),
        );
        await type(' till');
        await press('save');
        expect(await screen.findByTestId('somebody-first')).toHaveTextContent('Bo ');
        expect(screen.getByTestId('first-load')).toBeInTheDocument();
      },
    );

    it('leaves the archive when the contributor goes on with it (after BR4.4)', async () => {
      resource.restoreArticle.mockImplementation(() => answered(working));
      await open(held('taken_down', { archived: true, mayDelete: true }));
      expect(screen.getByTestId('held-note')).not.toHaveTextContent('Du kan ändra');
      await press('article-restore');
      await press('confirm-ok');
      expect(await screen.findByTestId('somebody-first')).toHaveTextContent('har sparat');
    });

    it('says that deleting also takes it from the contributor (after BR5.1)', async () => {
      resource.deleteArticle.mockImplementation(() => answered(working));
      await open(held('taken_down', { archived: true, mayDelete: true }));
      await press('article-delete');
      expect(screen.getByTestId('confirm-dialog')).toHaveTextContent(
        'Texten försvinner också för Nils Prov, med ändringar som inte har skickats in.',
      );
      await press('confirm-ok');
      expect(await screen.findByTestId('somebody-first')).toHaveTextContent('har sparat');
    });

    it.each([
      ['taken down', () => held('taken_down'), 'unchanged'],
      ['waiting again', () => text({ oncePublic: true }, { revision: 2 }), 'waiting'],
    ] as const)(
      'lets an administrator delete what has been public without archiving it: %s (leaving BR4.1)',
      async (_, make, contributorState) => {
        const article = make();
        article.submission!.canDelete = true;
        resource.deleteArticle.mockImplementation(() =>
          answered({ outcome: 'done', imagesLeft: false }),
        );
        await open(article);
        await press('article-delete');
        expect(screen.getByTestId('confirm-dialog')).toHaveTextContent('försvinner också för Nils');
        await press('confirm-ok');
        expect(resource.deleteArticle).toHaveBeenCalledExactlyOnceWith(
          'a-1',
          2,
          '',
          contributorState,
        );
        await waitFor(() => expect(onDecided).toHaveBeenCalledOnce());
      },
    );

    it('says that nothing was deleted when the contributor has gone on with it (leaving BR4.2)', async () => {
      const article = held();
      article.submission!.canDelete = true;
      resource.deleteArticle.mockImplementation(() => answered(working));
      await open(article);
      await press('article-delete');
      await press('confirm-ok');
      expect(await screen.findByTestId('delete-message')).toHaveTextContent('så inget raderades');
      expect(screen.getByTestId('somebody-first')).toHaveTextContent('har sparat');
    });

    it('offers no such button to an editor, or for what is public (leaving BR4.1)', async () => {
      await open(held());
      expect(screen.queryByTestId('article-delete')).not.toBeInTheDocument();
    });

    it('says when the access was removed while the text was open (leaving BR1.4)', async () => {
      await open();
      const record = makeRecord({ id: 2, kind: 'access_removed', by: 'Anna', own: true, at });
      access.decideOnText.mockImplementation(() =>
        answered({ outcome: 'state_changed', contributorState: 'left', record }),
      );
      await decide('return');
      expect(await screen.findByTestId('somebody-first')).toHaveTextContent(
        'Anna tog bort skribentens tillgång',
      );
      expect(screen.queryByTestId('own-decision')).not.toBeInTheDocument();
    });

    it('shows who has it when the editors do not, without the text (after BR4.8)', async () => {
      resource.getEditorialArticle.mockImplementation(() => answered(null));
      access.getRecords.mockImplementation(() =>
        answered({
          headline: 'En rubrik',
          contributorName: 'Nils Prov',
          contributorState: 'working',
          hasAccess: true,
          oncePublic: true,
          canDelete: false,
          records: [makeRecord()],
        }),
      );
      renderAsEditor(<ArticleEditPage id="a-1" isNew={false} />);
      expect(await screen.findByTestId('held-text')).toHaveTextContent(
        'Nils Prov arbetar med texten.',
      );
      expect(screen.queryByLabelText('Rubrik')).not.toBeInTheDocument();
    });
  });

  it("leaves everything there for Torgny's own articles (ID R-03)", async () => {
    await open(makeEditorialArticle());
    for (const shown of [
      'section-sources',
      'section-translation',
      'section-corrections',
      'section-claps',
      'archive-section',
      'edit-contributor',
      'edit-origin',
    ])
      expect(screen.getByTestId(shown)).toBeInTheDocument();
    expect(screen.queryByTestId('submission-panel')).not.toBeInTheDocument();
    expect(screen.queryByTestId('submission-return')).not.toBeInTheDocument();
  });

  it.each([
    ['return', 'Returnera texten till Nils Prov?'],
    ['decline', 'Avböj texten?'],
  ] as const)('goes back to Inkommet after a decision: %s', async (kind, title) => {
    await open();
    await press(`submission-${kind}`);
    expect(screen.getByRole('dialog', { name: title })).toBeInTheDocument();
    await press('decision-cancel');
    await decide(kind);
    expect(access.decideOnText).toHaveBeenCalledWith(kind, 'a-1', 1, 'Skriv om början.');
    expect(await screen.findByTestId('place')).toHaveTextContent(
      `"decided":{"kind":"${kind}","name":"Nils Prov"}`,
    );
    expect(onDecided).toHaveBeenCalled();
  });

  it('keeps the comment when the dialog is closed, and for each decision (decisions NFR7.39)', async () => {
    await open();
    await press('submission-return');
    await userEvent.type(screen.getByTestId('decision-comment'), 'Nästan klar.');
    await userEvent.keyboard('{Escape}');
    expect(screen.getByTestId('submission-return')).toHaveFocus();
    await press('submission-decline');
    expect(screen.getByTestId('decision-comment')).toHaveValue('');
    await press('decision-cancel');
    await press('submission-return');
    expect(screen.getByTestId('decision-comment')).toHaveValue('Nästan klar.');
  });

  it('asks for unsaved changes to be saved or dropped first', async () => {
    resource.saveArticle.mockImplementation(() =>
      answered({ outcome: 'saved', article: text({ changed: true }, { revision: 2 }) }),
    );
    await open();
    await type('!');
    await press('submission-return');
    expect(screen.getByTestId('decide-unsaved')).toHaveTextContent('Spara eller släng');
    await press('decide-save');
    expect(await screen.findByTestId('decision-changes')).toHaveTextContent('följer med');
    await press('decision-cancel');
    await type('?');
    await press('submission-return');
    await press('decide-drop');
    expect(screen.getByTestId('decision-dialog')).toBeInTheDocument();
    expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik');
    await userEvent.type(screen.getByTestId('decision-comment'), 'x');
    await press('decision-send');
    expect(access.decideOnText).toHaveBeenCalledWith('return', 'a-1', 2, 'x');
  });

  it.each([
    ['returned', 'Bo', 'Bo returnerade texten', false],
    ['declined', 'Bo', 'Bo avböjde texten', false],
    ['taken_back', 'Nils Prov', 'Nils Prov tog tillbaka texten', false],
    ['accepted', 'Bo', 'Bo publicerade texten', true],
  ] as const)(
    'says who was first when a save comes too late: %s',
    async (kind, by, words, canLoad) => {
      const at = '2026-12-30T10:00:00Z';
      const publishAt = kind === 'accepted' ? at : undefined;
      const record = makeRecord({ id: 2, kind, by, at, publishAt });
      const outcome = kind === 'accepted' ? 'conflict' : 'state_changed';
      resource.saveArticle.mockImplementation(() =>
        answered({ outcome, changedAt: at, changedBy: by, record }),
      );
      await open();
      await type(' till');
      await press('save');
      const notice = await screen.findByTestId('somebody-first');
      expect(notice).toHaveTextContent('Ditt beslut gäller inte');
      expect(notice).toHaveTextContent(words);
      expect(within(notice).getByText('Kopiera det som inte sparades')).toBeInTheDocument();
      expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik till');
      expect(screen.getByTestId('first-to-inbox')).toHaveAttribute('href', '/redaktion/inkommet');
      expect(Boolean(screen.queryByTestId('first-load'))).toBe(canLoad);
      expect(screen.queryByTestId('conflict')).not.toBeInTheDocument();
    },
  );

  it("shows today's conflict when only another editor's save came between", async () => {
    access.decideOnText.mockImplementation(() =>
      answered({
        outcome: 'conflict',
        changedAt: '2026-12-30T10:00:00Z',
        changedBy: 'Bo',
        record: makeRecord(),
      }),
    );
    await open();
    await decide('return');
    expect(await screen.findByTestId('conflict')).toHaveTextContent(
      'Någon annan har ändrat artikeln',
    );
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    await press('conflict-load');
    confirm.mockRestore();
    await userEvent.click(await screen.findByTestId('submission-return'));
    expect(screen.getByTestId('decision-comment')).toHaveValue('Skriv om början.');
  });

  it('says that the text has been submitted again', async () => {
    const at = '2026-12-30T11:00:00Z';
    resource.saveArticle.mockImplementation(() =>
      answered({ outcome: 'conflict', changedAt: at, record: makeRecord({ id: 4, at }) }),
    );
    await open();
    await type('!');
    await press('save');
    const notice = await screen.findByTestId('conflict');
    expect(notice).toHaveTextContent('Texten är inskickad igen');
    expect(notice).toHaveTextContent('Nils Prov skickade in en ny version');
    expect(within(notice).getByTestId('conflict-load')).toBeInTheDocument();
  });

  it("goes on after the editor's own decision, whose answer was lost (ID R-03)", async () => {
    const record = makeRecord({ id: 2, kind: 'returned', by: 'Anna', own: true, comment: 'x' });
    access.decideOnText.mockImplementation(() => answered({ outcome: 'state_changed', record }));
    await open();
    await decide('return');
    expect(await screen.findByTestId('place')).toHaveTextContent('"kind":"return"');
  });

  it("shows the editor's own publication, whose answer was lost, and keeps what was written since", async () => {
    const at = '2026-12-30T10:00:00Z';
    const record = makeRecord({
      id: 2,
      kind: 'accepted',
      by: 'Anna',
      own: true,
      at,
      publishAt: at,
    });
    await open();
    resource.saveArticle.mockImplementation(() =>
      answered({ outcome: 'conflict', changedAt: at, record }),
    );
    resource.getEditorialArticle.mockImplementation(() =>
      answered(
        text(
          { state: 'accepted', records: [makeRecord(), record] },
          { revision: 2, state: 'published', publishedAt: at },
        ),
      ),
    );
    await type(' till');
    await press('save');
    expect(await screen.findByTestId('own-decision')).toHaveTextContent('Anna publicerade texten');
    expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik till');
    expect(screen.getByTestId('publish-badge')).toHaveTextContent('Publicerad');
    expect(screen.queryByTestId('submission-return')).not.toBeInTheDocument();
  });

  it('leads from the check to the missing profile, and publishes when it is written (decisions BR2.6, NFR7.41)', async () => {
    const waiting = text({ profileMissing: true });
    waiting.content.contributorId = '';
    await open(waiting);
    await type(' till');
    await press('publish-now');
    const problem = await screen.findByTestId('problem-contributor-id');
    expect(problem).toHaveTextContent('Skribenten har ingen profil.');
    await userEvent.click(problem);
    expect(screen.getByTestId('write-profile')).toHaveFocus();

    access.saveProfile.mockImplementation(() =>
      answered({ outcome: 'saved', contributor: profile }),
    );
    await press('write-profile');
    expect(screen.getByTestId('contributor-name')).toHaveValue('Nils Prov');
    expect(screen.getByTestId('contributor-public')).toHaveTextContent(
      'syns för läsarna först när',
    );
    await press('contributor-save');
    await waitFor(() => expect(screen.queryByTestId('profile-missing')).not.toBeInTheDocument());
    expect(access.saveProfile.mock.calls[0]?.[0]).toBe('w-1');
    expect(screen.getByLabelText('Rubrik')).toHaveValue('En rubrik till');

    saves({ submission: makeSubmission() });
    resource.publishArticle.mockImplementation(() =>
      answered({
        outcome: 'done',
        article: text({ state: 'accepted' }, { state: 'published', revision: 3 }),
      }),
    );
    await press('publish-now');
    await waitFor(() => expect(resource.publishArticle).toHaveBeenCalled());
    expect(sent()).toMatchObject({ revision: 1, content: { contributorId: 'c-9' } });
    await waitFor(() => expect(onDecided).toHaveBeenCalled());
  });

  it('says that the text is gone, and shows what was decided', async () => {
    resource.getEditorialArticle.mockImplementation(() => answered(null));
    access.getRecords.mockImplementation(() =>
      answered({
        records: [makeRecord(), makeRecord({ id: 2, kind: 'declined', by: 'Bo', comment: 'Nej.' })],
      }),
    );
    renderAsEditor(<ArticleEditPage id="a-1" isNew={false} fromInbox />);
    expect(await screen.findByTestId('submission-gone')).toHaveTextContent('väntar inte längre');
    await press('show-records');
    expect(await screen.findAllByTestId('record')).toHaveLength(2);
    expect(screen.getByTestId('records-dialog')).toHaveTextContent('Nej.');
  });
});
