import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  makeAnalysis,
  makeAnalysisSummary,
  makeEditorialArticle,
  makeListItem,
} from '../test/editorialFactories';
import { answered, failed } from '../test/editorialRender';
import { renderWithProviders } from '../test/render';

const resource = vi.hoisted(() => ({
  signIn: vi.fn(),
  signOut: vi.fn(),
  hasSession: vi.fn(),
  onSessionEnd: vi.fn(),
  getEditorName: vi.fn(),
  listEditorialArticles: vi.fn(),
  getEditorialArticle: vi.fn(),
  saveArticle: vi.fn(),
  publishArticle: vi.fn(),
  unpublishArticle: vi.fn(),
  discardChanges: vi.fn(),
  listEditorialContributors: vi.fn(),
  saveContributor: vi.fn(),
  uploadImage: vi.fn(),
  listAnalyses: vi.fn(),
  getAnalysis: vi.fn(),
  getDrafts: vi.fn(),
  listArticleAnalyses: vi.fn(),
  linkAnalysis: vi.fn(),
  handleWithdrawal: vi.fn(),
  getTranslation: vi.fn(),
  getArticleDates: vi.fn(),
  getCorrections: vi.fn(),
  listCorrections: vi.fn(),
}));
vi.mock('../resources/editorialResource', () => resource);

const { default: EditorialApp } = await import('./EditorialApp');

const openTool = (path = '/redaktion') =>
  renderWithProviders(<EditorialApp />, { path, route: '/redaktion/*' });

async function fillIn(email = 'anna@example.org', password = 'ett långt lösenord') {
  await userEvent.type(screen.getByTestId('sign-in-email'), email);
  await userEvent.type(screen.getByTestId('sign-in-password'), password);
  await userEvent.click(screen.getByTestId('sign-in-submit'));
}

describe('signing in to the editor tool (FR1)', () => {
  let endSession: () => void;

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('scrollTo', vi.fn());
    resource.hasSession.mockResolvedValue(false);
    resource.onSessionEnd.mockImplementation((listener: () => void) => {
      endSession = listener;
      return vi.fn();
    });
    resource.getEditorName.mockImplementation(() => answered('Anna'));
    resource.signOut.mockResolvedValue(undefined);
    resource.listEditorialArticles.mockImplementation(() => answered([makeListItem()]));
    resource.listEditorialContributors.mockImplementation(() => answered([]));
    resource.getEditorialArticle.mockImplementation(() => answered(makeEditorialArticle()));
    resource.listArticleAnalyses.mockImplementation(() => answered([]));
    resource.getTranslation.mockImplementation(() => answered({ originals: [] }));
    resource.getArticleDates.mockImplementation(() => answered({}));
    resource.getCorrections.mockImplementation(() => answered({ reports: [], corrections: [] }));
    resource.listCorrections.mockImplementation(() => answered({ reports: [], corrections: [] }));
    resource.listAnalyses.mockImplementation(() =>
      answered({ sources: [], analyses: [makeAnalysisSummary()], failures: [] }),
    );
    resource.getDrafts.mockImplementation(() =>
      answered({ drafts: [], monthCostUsd: 0, budgetUsd: 10 }),
    );
    resource.getAnalysis.mockImplementation(() => answered(makeAnalysis()));
  });

  it('leads from the menu to all reports (US-0607 FR5.2)', async () => {
    resource.hasSession.mockResolvedValue(true);
    openTool();
    await userEvent.click(await screen.findByTestId('nav-reports'));
    expect(await screen.findByTestId('reports-count')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Anmälningar');
  });

  it('leads from the menu to the analyses and on to one of them (US-0701)', async () => {
    resource.hasSession.mockResolvedValue(true);
    openTool();
    await userEvent.click(await screen.findByTestId('nav-analyses'));
    expect(screen.getByRole('heading', { level: 1, name: 'Analyser' })).toBeInTheDocument();
    await userEvent.click(await screen.findByTestId('analysis-row-link'));
    expect(await screen.findByTestId('analysis-body')).toBeInTheDocument();
    expect(resource.getAnalysis).toHaveBeenCalledWith('n-1');
  });

  it('marks Articles in the menu on an article too, and the other parts on theirs (US-0613 FR1.1, FR1.2)', async () => {
    resource.hasSession.mockResolvedValue(true);
    openTool('/redaktion/artiklar/a-1');
    await screen.findByTestId('edit-headline');
    const menu = within(screen.getByRole('navigation', { name: 'Redaktionens meny' }));
    expect(menu.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Artiklar',
      'Analyser',
      'Anmälningar',
      'Skribenter',
      'Partier',
    ]);
    expect(screen.getByTestId('nav-articles')).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByTestId('nav-analyses'));
    expect(screen.getByTestId('nav-analyses')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('nav-articles')).not.toHaveAttribute('aria-current');
  });

  it('starts a new article from the top bar on every page (US-0613 FR1.3)', async () => {
    resource.hasSession.mockResolvedValue(true);
    openTool('/redaktion/skribenter');
    const start = await screen.findByTestId('new-article');
    expect(start).toHaveAttribute('href', '/redaktion/artiklar/ny');
    expect(start).toHaveAccessibleName('Ny artikel');
    await userEvent.click(start);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ny artikel' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('nav-articles')).toHaveAttribute('aria-current', 'page');
  });

  it('shows only the form to a visitor, whatever the address (FR1.1)', async () => {
    openTool('/redaktion/artiklar/a-1');
    expect(await screen.findByRole('heading', { level: 1, name: 'Logga in' })).toBeInTheDocument();
    expect(screen.queryByTestId('sign-out')).not.toBeInTheDocument();
    expect(resource.getEditorialArticle).not.toHaveBeenCalled();
    expect(resource.listEditorialArticles).not.toHaveBeenCalled();
  });

  it('signs in and shows the page that was asked for (FR1.1, FR1.2)', async () => {
    resource.signIn.mockImplementation(() => answered(null));
    openTool('/redaktion/artiklar/a-1');
    await screen.findByTestId('sign-in-form');
    await fillIn();
    expect(resource.signIn).toHaveBeenCalledWith('anna@example.org', 'ett långt lösenord');
    expect(await screen.findByTestId('edit-headline')).toHaveValue('En rubrik');
    expect(screen.getByTestId('signed-in-as')).toHaveTextContent('Inloggad som Anna');
  });

  it.each([
    ['wrong', 'E-postadressen eller lösenordet stämmer inte.'],
    ['too_many', 'För många försök.'],
    ['network', 'Det gick inte att nå inloggningen.'],
  ])('says why a sign-in failed: %s (FR1.3)', async (error, message) => {
    resource.signIn.mockImplementation(() => failed(error));
    openTool();
    await screen.findByTestId('sign-in-form');
    await fillIn();
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });

  it('tells an account that is not an editor, and shows nothing (FR1.4)', async () => {
    resource.hasSession.mockResolvedValue(true);
    resource.getEditorName.mockImplementation(() => answered(null));
    openTool();
    expect(await screen.findByTestId('no-access')).toHaveTextContent('Kontot har inte tillgång');
    expect(screen.queryByTestId('article-row')).not.toBeInTheDocument();
    expect(resource.listEditorialArticles).not.toHaveBeenCalled();
    await userEvent.click(screen.getByTestId('sign-out'));
    expect(screen.getByTestId('sign-in-form')).toBeInTheDocument();
  });

  it('takes everything away when an editor has been removed (FR1.6)', async () => {
    resource.hasSession.mockResolvedValue(true);
    resource.saveArticle.mockImplementation(() => failed('no_access'));
    openTool('/redaktion/artiklar/a-1');
    await userEvent.type(await screen.findByTestId('edit-headline'), '!');
    await userEvent.click(screen.getByTestId('save'));
    expect(await screen.findByTestId('no-access')).toBeInTheDocument();
    expect(screen.queryByTestId('edit-headline')).not.toBeInTheDocument();
  });

  it('takes everything off the page when signing out (FR1.2)', async () => {
    resource.hasSession.mockResolvedValue(true);
    openTool();
    await screen.findByTestId('article-row');
    await userEvent.click(screen.getByTestId('sign-out'));
    expect(screen.queryByTestId('article-row')).not.toBeInTheDocument();
    expect(screen.getByTestId('sign-in-form')).toBeInTheDocument();
    expect(resource.signOut).toHaveBeenCalledOnce();
  });

  it('keeps the text when the session ends, behind a form that covers it (FR1.7)', async () => {
    resource.hasSession.mockResolvedValue(true);
    resource.saveArticle.mockImplementation(() => failed('session_ended'));
    resource.signIn.mockImplementation(() => answered(null));
    openTool('/redaktion/artiklar/a-1');
    const headline = await screen.findByTestId('edit-headline');
    await userEvent.type(headline, ' som är ny');
    await userEvent.click(screen.getByTestId('save'));

    const dialog = await screen.findByRole('dialog', { name: 'Du har loggats ut' });
    expect(dialog).toHaveTextContent('Texten du arbetar med finns kvar');
    expect(within(dialog).getByTestId('sign-in-email')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(dialog).toBeInTheDocument();

    await fillIn();
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(screen.getByTestId('edit-headline')).toBe(headline);
    expect(headline).toHaveValue('En rubrik som är ny');
  });

  it('does the same when the session ends by itself or in another tab (FR1.7)', async () => {
    resource.hasSession.mockResolvedValue(true);
    openTool();
    await screen.findByTestId('article-row');
    act(() => endSession());
    expect(screen.getByTestId('session-expired')).toBeInTheDocument();
  });

  it('looks again when the browser shows the page from its memory (FR1.2)', async () => {
    resource.hasSession.mockResolvedValue(true);
    openTool();
    await screen.findByTestId('article-row');
    resource.hasSession.mockResolvedValue(false);
    fireEvent(window, Object.assign(new Event('pageshow'), { persisted: true }));
    expect(await screen.findByTestId('session-expired')).toBeInTheDocument();
  });

  it('offers another try when the service cannot be reached', async () => {
    resource.hasSession.mockResolvedValue(true);
    resource.getEditorName.mockImplementationOnce(() => failed('network'));
    openTool();
    await userEvent.click(await screen.findByTestId('unavailable-retry'));
    expect(await screen.findByTestId('article-row')).toBeInTheDocument();
  });

  it('asks before signing out from unsaved changes (FR3.6)', async () => {
    resource.hasSession.mockResolvedValue(true);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    openTool('/redaktion/artiklar/a-1');
    await userEvent.type(await screen.findByTestId('edit-headline'), '!');
    await userEvent.click(screen.getByTestId('sign-out'));
    expect(screen.getByTestId('edit-headline')).toBeInTheDocument();
    confirm.mockReturnValue(true);
    await userEvent.click(screen.getByTestId('sign-out'));
    expect(screen.getByTestId('sign-in-form')).toBeInTheDocument();
    confirm.mockRestore();
  });

  it('is not indexed, and follows the choice of language (NFR5, NFR6)', async () => {
    openTool();
    await screen.findByTestId('sign-in-form');
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    );
    expect(document.title).toBe('Redaktion – Torgny');
    await userEvent.click(screen.getByTestId('language-switch-en'));
    expect(screen.getByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(document.title).toBe('Editorial – Torgny');
  });

  it('has a page for addresses that do not exist', async () => {
    resource.hasSession.mockResolvedValue(true);
    openTool('/redaktion/finns-inte');
    expect(
      await screen.findByRole('heading', { level: 1, name: /finns inte/ }),
    ).toBeInTheDocument();
  });

  it('gives a new article its own address after the first save, without starting over (FR3.1)', async () => {
    resource.hasSession.mockResolvedValue(true);
    resource.saveArticle.mockImplementation((request: { id: string }) =>
      answered({
        outcome: 'saved',
        article: makeEditorialArticle(
          { id: request.id },
          { headline: 'Ny', slug: 'ny', body: '', language: '', sections: [], contributorId: '' },
        ),
      }),
    );
    openTool('/redaktion/artiklar/ny');
    const headline = await screen.findByTestId('edit-headline');
    await userEvent.type(headline, 'Ny');
    await userEvent.click(screen.getByTestId('save'));
    await waitFor(() => expect(screen.getByTestId('save-state')).toHaveTextContent('Sparad'));
    expect(screen.getByTestId('edit-headline')).toBe(headline);
    expect(resource.getEditorialArticle).not.toHaveBeenCalled();
    // The second save continues from the first.
    await userEvent.type(headline, 'are');
    await userEvent.click(screen.getByTestId('save'));
    const [first, second] = resource.saveArticle.mock.calls.map(([request]) => request);
    expect(first).toMatchObject({ revision: null, slugProposed: true });
    expect(second).toMatchObject({ id: first.id, revision: 1 });
  });
});
