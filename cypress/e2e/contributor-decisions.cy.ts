// What editors decide about a contributor's text, and what the contributor then sees (US-0201): what only a
// real browser can show. Who may do what is tested in the database (supabase/tests/), and the calls against a
// real one in contributorWriting.integration.test.ts.
import { CONTRIBUTOR, type EditorialStub } from '../support/editorialStub.ts';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);
const TEXT_ID = 'b0000000-0000-4000-8000-000000000001';
const TEXT = `/redaktion/inkommet/${TEXT_ID}`;

describe('Deciding about a submitted text', () => {
  let stub: EditorialStub;

  beforeEach(() => {
    cy.stubArticlesApi();
    cy.stubEditorial().then((made) => {
      stub = made;
      stub.texts.unshift({
        id: TEXT_ID,
        revision: 1,
        state: 'waiting',
        saved_at: '2026-12-15T11:00:00+00:00',
        content: {
          language: 'sv',
          // One long word, as they can be in Swedish.
          headline: 'Kommunalförbundssamverkansöverenskommelserna',
          standfirst: 'Kort om byn.',
          body: 'Ett **viktigt** ord.',
          suggested_format: 'column',
          suggested_section: 'eu',
        },
      });
    });
  });

  const callsOf = (name: string) => stub.calls.filter((call) => call.name === name);
  const openAsEditor = (path = TEXT) => {
    cy.visit(path);
    cy.signInAsEditor();
  };
  /** Signs in on the page where the editor signed out, which a contributor does not have. */
  const goOnAsContributor = () => {
    cy.signInAsContributor();
    cy.contains('main a', 'Till mina texter').click();
  };
  const decide = (kind: 'return' | 'decline', comment: string) => {
    get(`submission-${kind}`).click();
    get('decision-comment').type(comment);
    get('decision-send').click();
  };

  it('returns a text with changes, and the contributor submits it again (US4.3)', () => {
    openAsEditor();
    get('edit-standfirst').clear().type('Kort om skolan.');
    get('save').click();
    get('save-state').should('contain.text', 'Sparad');
    get('submission-return').click();
    get('decision-changes').should('be.visible');
    // Closed with the keyboard: the comment stays, and the button has the focus again.
    get('decision-comment').type('Skriv om början.');
    cy.press(Cypress.Keyboard.Keys.ESC);
    get('decision-dialog').should('not.exist');
    cy.focused().should('have.attr', 'data-testid', 'submission-return').click();
    get('decision-comment').should('have.value', 'Skriv om början.');
    get('decision-send').click();

    cy.location('pathname').should('eq', '/redaktion/inkommet');
    get('inbox-decided').should('have.text', `Texten är returnerad till ${CONTRIBUTOR.name}.`);
    cy.focused().should('contain.text', 'Texten är returnerad');
    get('nav-inbox-count').should('not.exist');
    get('past-row').should('have.length', 1).and('contain.text', 'Returnerad');
    get('past-records').click();
    get('records-dialog').should('contain.text', 'Skriv om början.');
    cy.press(Cypress.Keyboard.Keys.ESC);
    get('sign-out').click();

    goOnAsContributor();
    get('text-row').should('contain.text', 'Returnerad');
    get('text-row-link').click();
    get('from-editors')
      .should('contain.text', 'Skriv om början.')
      .and('contain.text', 'En redaktör har ändrat i texten.');
    get('edit-standfirst').should('have.value', 'Kort om skolan.');
    get('edit-headline').type('!');
    get('submit').click();
    get('text-submitted').should('be.visible');
    get('sign-out').click();

    cy.signInAsEditor();
    get('nav-inbox').click();
    get('inbox-row').should('contain.text', 'Inskickad igen');
  });

  it('declines a text, which the contributor can then only read (US4.4)', () => {
    openAsEditor();
    decide('decline', 'Vi har redan en text om det.');
    get('inbox-decided').should('have.text', 'Texten är avböjd.');
    get('sign-out').click();
    goOnAsContributor();
    get('text-row-link').click();
    get('text-state').should('have.text', 'Avböjd');
    get('from-editors').should('contain.text', 'Vi har redan en text om det.');
    get('read-text').find('input, textarea, select, button').should('not.exist');
  });

  it('leads to the missing profile, and publishes when it is written (US4.2, US5.2)', () => {
    openAsEditor();
    get('publish-now').click();
    get('problem-contributor-id').should('contain.text', 'ingen profil').click();
    cy.focused().should('have.attr', 'data-testid', 'write-profile').click();
    get('contributor-name').should('have.value', CONTRIBUTOR.name);
    get('contributor-public').should('contain.text', 'först när');
    get('contributor-role').type('Lärare');
    get('contributor-bio').type('Skriver om skolan.');
    get('contributor-save').click();
    get('profile-missing').should('not.exist');
    get('publish-now').click();
    get('publish-badge').should('have.text', 'Publicerad');
    get('submission-return').should('not.exist');
    get('nav-inbox-count').should('not.exist');
    cy.then(() => {
      expect(callsOf('editorial_save_profile')).to.have.length(1);
      expect(callsOf('editorial_publish').at(-1)?.args).to.include({ p_action: 'publish' });
    });
  });

  it('says who was first, and keeps what was written (BR1.3)', () => {
    openAsEditor();
    get('edit-headline').type('!');
    cy.then(() => stub.decideAsSomebodyElse(TEXT_ID, 'returned', 'Kortare.'));
    get('save').click();
    get('somebody-first')
      .should('contain.text', 'Ditt beslut gäller inte')
      .and('contain.text', 'Erik Lund returnerade texten');
    get('edit-headline').should('have.value', 'Kommunalförbundssamverkansöverenskommelserna!');
    // Cypress says yes to the question about unsaved changes.
    get('first-to-inbox').click();
    get('past-row').should('have.length', 1);
  });

  it('gives a text back to the contributor who wants to change it (US3.2)', () => {
    cy.visit(`/redaktion/texter/${TEXT_ID}`);
    cy.signInAsContributor();
    get('take-back').click();
    get('text-notice').should('have.text', 'Texten är ett utkast igen.');
    cy.focused().should('contain.text', 'Redigera text');
    get('edit-headline').type('!');
    get('save').click();
    get('save-state').should('contain.text', 'Sparad');
  });

  it('invites somebody and writes the profile at the same time (US5.2)', () => {
    openAsEditor('/redaktion/skribenter');
    get('access-invite').click();
    get('invite-name').type('Ada Prov');
    get('invite-email').type('ada@example.org');
    get('profile-new').check();
    get('contributor-role').type('Lärare');
    get('contributor-bio').type('Skriver om skolan.');
    get('invite-send').click();
    get('invite-dialog').should('not.exist');
    get('access-result').should('contain.text', 'Inbjudan är skickad till Ada Prov.');
    cy.contains('[data-testid="access-row"]', 'Ada Prov').within(() => {
      get('access-profile').click();
    });
    get('contributor-role').should('have.value', 'Lärare');
    get('contributor-public').should('contain.text', 'först när');
  });

  for (const width of [320, 1280]) {
    it(`fits and is accessible at ${width} px in both languages (NFR5, NFR6)`, () => {
      const checkOnce = () => {
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
      };
      const check = () => {
        for (const language of ['en', 'sv']) {
          get(`language-switch-${language}`).click();
          cy.get('html').should('have.attr', 'lang', language);
          checkOnce();
        }
      };
      cy.viewport(width, 800);
      openAsEditor('/redaktion/inkommet');
      get('inbox-row').should('contain.text', 'Profil saknas');
      check();
      get('inbox-row-link').click();
      get('submission-panel').should('be.visible');
      check();
      get('write-profile').click();
      get('contributor-dialog').should('be.visible');
      checkOnce();
      get('contributor-cancel').click();
      get('submission-decline').click();
      get('decision-send').click();
      get('decision-dialog').should('contain.text', 'Skriv en kommentar.');
      checkOnce();
      get('decision-cancel').click();
      get('edit-standfirst').type('!');
      cy.then(() => stub.decideAsSomebodyElse(TEXT_ID, 'returned', 'Kommentar '.repeat(40)));
      get('save').click();
      get('somebody-first').should('be.visible');
      check();
      get('first-to-inbox').click();
      get('past-row').should('be.visible');
      check();
      get('past-records').click();
      get('record').should('have.length', 2);
      checkOnce();
      cy.press(Cypress.Keyboard.Keys.ESC);
      get('nav-contributors').click();
      get('access-invite').click();
      get('profile-new').check();
      get('contributor-role').scrollIntoView().should('be.visible');
      checkOnce();
      get('profile-existing').check();
      get('invite-send').click();
      checkOnce();
      get('invite-cancel').click();
      get('sign-out').click();

      goOnAsContributor();
      get('text-row').should('be.visible');
      check();
      get('text-row-link').click();
      get('from-editors').should('be.visible');
      check();
      get('submit').click();
      get('take-back').should('be.visible');
      check();
    });
  }
});
