import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  makeAnalysis,
  makeAnalysisSummary,
  makeEditorialArticle,
  makeListItem,
  makeOwnText,
} from '../test/editorialFactories';
import { CONTRIBUTOR_TERMS_VERSION } from '../domain/contributorTerms';
import { answered, failed } from '../test/editorialRender';
import { renderWithProviders } from '../test/render';

const resource = vi.hoisted(() => ({
  signIn: vi.fn(),
  signOut: vi.fn(),
  hasSession: vi.fn(),
  onSessionEnd: vi.fn(),
  getAccount: vi.fn(),
  onAccount: vi.fn(),
  whoAmI: vi.fn(),
  acceptTerms: vi.fn(),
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
  getClapsSetting: () =>
    Promise.resolve({ ok: true, data: { on: true, otherVersion: false } }),
}));
vi.mock('../resources/editorialResource', () => resource);
const access = vi.hoisted(() => ({
  listWaiting: vi.fn(),
  listAccess: vi.fn(),
  openLink: vi.fn(),
  choosePassword: vi.fn(),
}));
vi.mock('../resources/accessResource', () => access);
const own = vi.hoisted(() => ({
  listOwnTexts: vi.fn(),
  getOwnText: vi.fn(),
  saveOwnText: vi.fn(),
  submitOwnText: vi.fn(),
  addPicture: vi.fn(),
}));
vi.mock('../resources/contributorResource', () => own);
vi.mock('./imageFile', () => ({
  prepareImage: () => Promise.resolve({ ok: true, data: new Blob(['y']) }),
  IMAGE_TYPES: ['image/jpeg'],
}));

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
  let signedInElsewhere: (account: string) => void;

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('scrollTo', vi.fn());
    resource.hasSession.mockResolvedValue(false);
    resource.onSessionEnd.mockImplementation((listener: () => void) => {
      endSession = listener;
      return vi.fn();
    });
    resource.whoAmI.mockImplementation(() => answered({ role: 'editor', name: 'Anna' }));
    resource.getAccount.mockResolvedValue('u-anna');
    resource.onAccount.mockImplementation((listener: (account: string) => void) => {
      signedInElsewhere = listener;
      return vi.fn();
    });
    access.listWaiting.mockImplementation(() => answered({ count: 0, texts: [] }));
    access.listAccess.mockImplementation(() => answered([]));
    own.listOwnTexts.mockImplementation(() => answered([]));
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
      'Inkommet',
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
    resource.whoAmI.mockImplementation(() => answered({ role: 'none' }));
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
    resource.getAccount.mockResolvedValue(null);
    fireEvent(window, Object.assign(new Event('pageshow'), { persisted: true }));
    expect(await screen.findByTestId('session-expired')).toBeInTheDocument();
  });

  it('offers another try when the service cannot be reached', async () => {
    resource.hasSession.mockResolvedValue(true);
    resource.whoAmI.mockImplementationOnce(() => failed('network'));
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

  describe('for a contributor too (US-0201)', () => {
    const nils = {
      role: 'contributor',
      name: 'Nils',
      contributorId: 'c-9',
      language: 'sv',
      byline: { name: 'Nils Prov' },
      terms: null,
    };
    const becomeNils = (
      terms: { version: string; first: boolean } | null = null,
      language = 'sv',
    ) => {
      resource.getAccount.mockResolvedValue('u-nils');
      resource.whoAmI.mockImplementation(() => answered({ ...nils, terms, language }));
    };

    it('shows their own menu and pages, and none of the editors’ (writing BR3.2)', async () => {
      resource.hasSession.mockResolvedValue(true);
      becomeNils();
      openTool();
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Mina texter' }),
      ).toBeInTheDocument();
      const menu = within(screen.getByRole('navigation', { name: 'Skribentens meny' }));
      expect(menu.getAllByRole('link').map((link) => link.textContent)).toEqual(['Mina texter']);
      expect(screen.getByTestId('new-text')).toHaveAttribute('href', '/redaktion/texter/ny');
      expect(screen.getByTestId('foot-privacy')).toBeInTheDocument();
      // In a new tab, so that unsaved text is kept (US-0214 FR3.3).
      const guide = screen.getByRole('link', {
        name: 'Guide för skribenter (öppnas i en ny flik)',
      });
      expect(guide).toHaveAttribute('href', '/skribenter');
      expect(guide).toHaveAttribute('target', '_blank');
      expect(resource.listEditorialArticles).not.toHaveBeenCalled();
      expect(access.listWaiting).not.toHaveBeenCalled();
    });

    it.each([
      ['reading', 'getOwnText', () => Promise.resolve()],
      ['saving', 'saveOwnText', () => userEvent.click(screen.getByTestId('save'))],
      ['submitting', 'submitOwnText', () => userEvent.click(screen.getByTestId('submit'))],
      [
        'adding a picture',
        'addPicture',
        () =>
          userEvent.upload(
            screen.getByTestId('lead-image'),
            new File(['x'], 'bild.jpg', { type: 'image/jpeg' }),
          ),
      ],
    ] as const)(
      'takes the text off the page when the access has been removed, while %s (leaving BR1.3)',
      async (_, call, act) => {
        resource.hasSession.mockResolvedValue(true);
        becomeNils();
        const text = makeOwnText();
        own.getOwnText.mockImplementation(() => answered(text));
        own.saveOwnText.mockImplementation(() => answered({ outcome: 'saved', text }));
        own[call].mockImplementation(() => failed('no_access'));
        openTool('/redaktion/texter/t-1');
        if (call !== 'getOwnText') {
          await userEvent.type(await screen.findByTestId('edit-headline'), ' hemligt');
        }
        await act();
        expect(await screen.findByTestId('no-access')).toBeInTheDocument();
        expect(own[call]).toHaveBeenCalled();
        expect(screen.queryByTestId('edit-headline')).not.toBeInTheDocument();
        expect(document.body).not.toHaveTextContent('hemligt');
        expect(screen.queryByDisplayValue(/hemligt/)).not.toBeInTheDocument();
      },
    );

    it('says that an editor’s address does not exist (writing BR3.2)', async () => {
      resource.hasSession.mockResolvedValue(true);
      becomeNils();
      openTool('/redaktion/artiklar/a-1');
      expect(
        await screen.findByRole('heading', { level: 1, name: /finns inte/ }),
      ).toBeInTheDocument();
      expect(screen.getByTestId('to-list')).toHaveTextContent('Till mina texter');
      expect(resource.getEditorialArticle).not.toHaveBeenCalled();
    });

    it('empties the page and starts over when somebody else signs in in another tab (NFR1.13)', async () => {
      resource.hasSession.mockResolvedValue(true);
      openTool('/redaktion/artiklar/a-1');
      await userEvent.type(await screen.findByTestId('edit-headline'), ' hemligt');
      let answer = (_value: unknown) => {};
      resource.getAccount.mockResolvedValue('u-nils');
      resource.whoAmI.mockImplementation(() => new Promise((resolve) => (answer = resolve)));

      act(() => signedInElsewhere('u-nils'));
      expect(screen.queryByTestId('edit-headline')).not.toBeInTheDocument();
      expect(screen.queryByTestId('signed-in-as')).not.toBeInTheDocument();

      await waitFor(() => expect(resource.whoAmI).toHaveBeenCalledTimes(2));
      await act(async () => answer({ ok: true, data: nils }));
      expect(await screen.findByTestId('signed-in-as')).toHaveTextContent('Inloggad som Nils');
    });

    it('leaves the page alone when the same person signs in again', async () => {
      resource.hasSession.mockResolvedValue(true);
      openTool('/redaktion/artiklar/a-1');
      const headline = await screen.findByTestId('edit-headline');
      act(() => signedInElsewhere('u-anna'));
      expect(screen.getByTestId('edit-headline')).toBe(headline);
      expect(resource.whoAmI).toHaveBeenCalledOnce();
    });

    it('starts over when another person signs in over an ended session', async () => {
      resource.hasSession.mockResolvedValue(true);
      resource.signIn.mockImplementation(() => {
        becomeNils();
        return answered(null);
      });
      openTool('/redaktion/artiklar/a-1');
      await screen.findByTestId('edit-headline');
      act(() => endSession());
      await fillIn();
      expect(await screen.findByTestId('signed-in-as')).toHaveTextContent('Inloggad som Nils');
      expect(screen.queryByTestId('edit-headline')).not.toBeInTheDocument();
    });

    it('asks again when the account changed while it was being asked about', async () => {
      resource.hasSession.mockResolvedValue(true);
      resource.getAccount.mockResolvedValueOnce('u-anna').mockResolvedValue('u-nils');
      resource.whoAmI
        .mockImplementationOnce(() => answered({ role: 'editor', name: 'Anna' }))
        .mockImplementation(() => answered(nils));
      openTool();
      expect(await screen.findByTestId('signed-in-as')).toHaveTextContent('Inloggad som Nils');
      expect(resource.listEditorialArticles).not.toHaveBeenCalled();
    });

    describe('who has terms to accept (US1.6)', () => {
      const firstTime = { version: CONTRIBUTOR_TERMS_VERSION, first: true };
      const changed = { version: CONTRIBUTOR_TERMS_VERSION, first: false };

      /** Writes something and saves it, when new terms have just come. */
      async function saveUnderNewTerms() {
        resource.hasSession.mockResolvedValue(true);
        becomeNils();
        own.getOwnText.mockImplementation(() => answered(makeOwnText()));
        own.saveOwnText.mockImplementationOnce(() => {
          becomeNils(changed);
          return answered({ outcome: 'terms_required' });
        });
        openTool('/redaktion/texter/t-1');
        const headline = await screen.findByTestId('edit-headline');
        await userEvent.type(headline, ' hemligt');
        await userEvent.click(screen.getByTestId('save'));
        const dialog = await screen.findByRole('dialog', { name: 'Villkoren har ändrats' });
        return { headline, dialog };
      }

      it('shows only the terms at sign-in, in the language of the invitation (entry BR1.6)', async () => {
        resource.hasSession.mockResolvedValue(true);
        becomeNils(firstTime, 'en');
        openTool();
        expect(
          await screen.findByRole('heading', { level: 1, name: 'Before you write' }),
        ).toBeInTheDocument();
        expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
        expect(own.listOwnTexts).not.toHaveBeenCalled();
        // One question about who it is, which also tells about the terms (entry NFR7.19).
        expect(resource.whoAmI).toHaveBeenCalledOnce();

        resource.acceptTerms.mockImplementation(() => {
          becomeNils(null, 'en');
          return answered('accepted');
        });
        await userEvent.click(screen.getByTestId('terms-accept'));
        expect(
          await screen.findByRole('heading', { level: 1, name: 'My texts' }),
        ).toBeInTheDocument();
        expect(resource.acceptTerms).toHaveBeenCalledWith('c-9', CONTRIBUTOR_TERMS_VERSION);
      });

      it('changes nothing when the person signs out instead (entry BR1.8)', async () => {
        resource.hasSession.mockResolvedValue(true);
        becomeNils(firstTime);
        openTool();
        await userEvent.click(await screen.findByTestId('terms-sign-out'));
        expect(screen.getByTestId('sign-in-form')).toBeInTheDocument();
        expect(resource.signOut).toHaveBeenCalledOnce();
        expect(resource.acceptTerms).not.toHaveBeenCalled();
      });

      it('goes back to the sign-in form when the session ends before anything is open', async () => {
        resource.hasSession.mockResolvedValue(true);
        becomeNils(firstTime);
        openTool();
        await screen.findByTestId('terms-at-sign-in');
        act(() => endSession());
        expect(screen.getByRole('heading', { level: 1, name: 'Logga in' })).toBeInTheDocument();
      });

      it('covers a text with new terms, and the text is still there afterwards (entry BR1.7)', async () => {
        const { headline, dialog } = await saveUnderNewTerms();
        expect(dialog).toHaveTextContent('Det du har skrivit finns kvar.');
        await userEvent.keyboard('{Escape}');
        expect(dialog).toBeInTheDocument();
        resource.acceptTerms.mockImplementation(() => {
          becomeNils();
          return answered('accepted');
        });
        await userEvent.click(within(dialog).getByTestId('terms-accept'));
        await waitFor(() => expect(dialog).not.toBeInTheDocument());
        expect(screen.getByTestId('edit-headline')).toBe(headline);
        expect(headline).toHaveValue('Därför behövs byn hemligt');
        expect(screen.getByTestId('save-failed')).toHaveTextContent(
          'Texten är inte sparad än. Spara igen.',
        );
      });

      it('warns before signing out from an unsaved text under the terms (entry W2)', async () => {
        const { dialog } = await saveUnderNewTerms();
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
        await userEvent.click(within(dialog).getByTestId('terms-sign-out'));
        expect(dialog).toBeInTheDocument();
        confirm.mockReturnValue(true);
        await userEvent.click(within(dialog).getByTestId('terms-sign-out'));
        expect(screen.getByTestId('sign-in-form')).toBeInTheDocument();
        confirm.mockRestore();
      });

      it('empties the page when somebody else signs in in another tab (entry NR R-01)', async () => {
        await saveUnderNewTerms();
        resource.getAccount.mockResolvedValue('u-anna');
        resource.whoAmI.mockImplementation(() => answered({ role: 'editor', name: 'Anna' }));
        act(() => signedInElsewhere('u-anna'));
        expect(screen.queryByTestId('terms-dialog')).not.toBeInTheDocument();
        expect(screen.queryByTestId('edit-headline')).not.toBeInTheDocument();
        expect(await screen.findByTestId('signed-in-as')).toHaveTextContent('Inloggad som Anna');
      });

      it('covers the text also when the terms came before the person signed in again', async () => {
        resource.hasSession.mockResolvedValue(true);
        becomeNils();
        resource.signIn.mockImplementation(() => {
          becomeNils(changed);
          return answered(null);
        });
        own.getOwnText.mockImplementation(() => answered(makeOwnText()));
        openTool('/redaktion/texter/t-1');
        const headline = await screen.findByTestId('edit-headline');
        await userEvent.type(headline, '!');
        act(() => endSession());
        expect(screen.getByTestId('forgotten-password')).toHaveAttribute('target', '_blank');
        await fillIn();
        expect(await screen.findByTestId('terms-dialog')).toBeInTheDocument();
        expect(screen.queryByTestId('session-expired')).not.toBeInTheDocument();
        expect(headline).toHaveValue('Därför behövs byn!');
      });

      it('keeps the text when it cannot be asked who it is', async () => {
        resource.hasSession.mockResolvedValue(true);
        becomeNils();
        own.getOwnText.mockImplementation(() => answered(makeOwnText()));
        own.saveOwnText.mockImplementation(() => answered({ outcome: 'terms_required' }));
        openTool('/redaktion/texter/t-1');
        const headline = await screen.findByTestId('edit-headline');
        await userEvent.type(headline, '!');
        resource.whoAmI.mockImplementation(() => failed('network'));
        await userEvent.click(screen.getByTestId('save'));
        expect(await screen.findByTestId('save-failed')).toHaveTextContent('Spara igen.');
        expect(headline).toHaveValue('Därför behövs byn!');
      });
    });

    it('leads from sign-in to a forgotten password, in the same tab (US1.5)', async () => {
      openTool();
      const link = await screen.findByRole('link', { name: 'Glömt lösenordet?' });
      expect(link).not.toHaveAttribute('target');
      await userEvent.click(link);
      expect(await screen.findByTestId('password-ask-form')).toBeInTheDocument();
    });

    it('shows an editor how many texts wait, and looks again on the next page (US4.1)', async () => {
      resource.hasSession.mockResolvedValue(true);
      access.listWaiting.mockImplementationOnce(() => answered({ count: 3, texts: [] }));
      openTool();
      expect(
        await screen.findByRole('link', { name: 'Inkommet, 3 texter väntar' }),
      ).toBeInTheDocument();
      await userEvent.click(screen.getByTestId('nav-reports'));
      await waitFor(() => expect(screen.queryByTestId('nav-inbox-count')).not.toBeInTheDocument());
    });

    it('takes the code of an invitation out of the address, also of a second one (NFR1.10)', async () => {
      const setItem = vi.spyOn(Storage.prototype, 'setItem');
      access.openLink.mockImplementation(() => {
        expect(window.location.hash).toBe('');
        return answered('invitation');
      });
      const follow = (code: string) =>
        window.history.replaceState({ idx: 4 }, '', `/redaktion/losenord#kod=${code}`);
      follow('first');
      const { unmount } = openTool('/redaktion/losenord');
      expect(window.location.hash).toBe('');
      expect(window.history.state).toEqual({ idx: 4 });
      expect(await screen.findByTestId('password-form')).toBeInTheDocument();
      expect(access.openLink).toHaveBeenLastCalledWith('first');
      unmount();
      follow('second');
      openTool('/redaktion/losenord');
      await waitFor(() => expect(access.openLink).toHaveBeenLastCalledWith('second'));
      expect(JSON.stringify(setItem.mock.calls)).not.toMatch(/first|second/);
      setItem.mockRestore();
      window.history.replaceState(null, '', '/');
    });
  });
});
