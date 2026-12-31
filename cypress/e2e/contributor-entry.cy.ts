// Accepting the terms, and a new password (US-0201): what only a real browser can show. Who may accept, and
// who gets a link, is tested in the database (supabase/tests/contributor_entry.test.sql).
import { CONTRIBUTOR_TERMS_VERSION } from '../../src/domain/contributorTerms.ts';
import { CONTRIBUTOR, type EditorialStub, LINK_CODE } from '../support/editorialStub.ts';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);
const TERMS = '/skribentvillkor';
const FIRST_TIME = { version: CONTRIBUTOR_TERMS_VERSION, first: true };
const CHANGED = { version: CONTRIBUTOR_TERMS_VERSION, first: false };

/** In both languages, and Swedish last. */
const checkBoth = (languageSwitch: string) => {
  for (const language of ['en', 'sv']) {
    get(`${languageSwitch}-${language}`).filter(':visible').click();
    cy.get('html').should('have.attr', 'lang', language);
    cy.assertNoHorizontalScroll();
    cy.checkSeriousA11y();
  }
};

describe('Getting in to write for Torgny', () => {
  let stub: EditorialStub;

  beforeEach(() => {
    cy.stubArticlesApi();
    cy.stubEditorial().then((made) => {
      stub = made;
    });
  });

  const callsOf = (name: string) => stub.calls.filter((call) => call.name === name);

  it('shows only the terms until they are accepted, by keyboard alone (US1.6, NFR5)', () => {
    const tabTo = (testId: string, presses = 40): void => {
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.focused().then(($element) => {
        if ($element.attr('data-testid') === testId) return;
        expect(presses, `Tab presses left to reach ${testId}`).to.be.greaterThan(0);
        tabTo(testId, presses - 1);
      });
    };
    stub.terms = FIRST_TIME;
    cy.visit('/redaktion/texter/ny');
    cy.signInAsContributor();
    cy.contains('h1', 'Innan du skriver').should('be.visible');
    cy.focused().should('contain.text', 'Innan du skriver');
    get('edit-headline').should('not.exist');
    tabTo('terms-accept');
    cy.press(Cypress.Keyboard.Keys.SPACE);
    // On to the page that was asked for.
    get('edit-headline').should('be.visible');
    cy.then(() => {
      expect(callsOf('contributor_accept_terms').map(({ args }) => args)).to.deep.equal([
        { p_contributor: CONTRIBUTOR.id, p_version: CONTRIBUTOR_TERMS_VERSION },
      ]);
    });
  });

  it('covers a text with new terms, and keeps every word of it (entry BR1.7)', () => {
    cy.visit('/redaktion/texter/ny');
    cy.signInAsContributor();
    get('edit-headline').type('Därför behövs byn');
    cy.then(() => {
      stub.terms = CHANGED;
    });
    get('save').click();
    get('terms-dialog').should('be.visible').and('contain.text', 'Det du har skrivit finns kvar.');
    cy.focused().should('have.text', 'Villkoren har ändrats');
    // The dialog cannot be closed, and the page behind it cannot be reached.
    cy.press(Cypress.Keyboard.Keys.ESC);
    get('terms-dialog').should('be.visible');
    get('terms-accept').click();
    get('terms-dialog').should('not.exist');
    get('edit-headline').should('have.value', 'Därför behövs byn');
    get('save-failed').should('have.text', 'Texten är inte sparad än. Spara igen.');
    get('save').click();
    get('save-state').should('contain.text', 'Sparad');
    cy.then(() => {
      expect(stub.texts[0]).to.have.nested.property('content.headline', 'Därför behövs byn');
    });
  });

  it('replaces a forgotten password through a link (US1.5)', () => {
    cy.visit('/redaktion');
    get('forgotten-password').click();
    get('password-ask-form').should('be.visible');
    get('password-email').type(`${CONTRIBUTOR.email}{enter}`);
    get('password-asked').should('contain.text', 'Om adressen har tillgång till Torgny');
    cy.focused().should('have.attr', 'data-testid', 'password-asked');
    cy.then(() => {
      expect(callsOf('access forgot').map(({ args }) => args)).to.deep.equal([
        { action: 'forgot', email: CONTRIBUTOR.email, language: 'sv' },
      ]);
    });

    // The link in the e-mail, in the same tab.
    cy.window().then((win) => {
      win.location.hash = `kod=${LINK_CODE}`;
    });
    get('password-form').should('contain.text', 'Du loggas ut på alla andra enheter');
    cy.location('href').should('not.contain', LINK_CODE);
    get('password-field').type(`${CONTRIBUTOR.password}{enter}`);
    cy.contains('h1', 'Mina texter').should('be.visible');
  });

  it('offers a new link when the one that was used does not work (US1.5)', () => {
    cy.visit('/redaktion/losenord#kod=fel');
    get('password-ask-again').click();
    cy.focused().should('have.attr', 'data-testid', 'password-email').type('nils{enter}');
    get('password-ask-form').should('contain.text', 'Skriv en e-postadress');
    cy.then(() => {
      expect(callsOf('access forgot')).to.have.length(0);
    });
  });

  it('lets everybody read the terms, also when the content service fails (entry BR1.9)', () => {
    cy.stubArticlesApi({ failing: ['get', 'list', 'filters', 'home', 'contributor'] });
    cy.visit(TERMS);
    cy.get('h1').should('have.length', 1).and('have.text', 'Villkor för skribenter');
    cy.title().should('eq', 'Villkor för skribenter – Torgny');
    cy.get('main h2').should('have.length', 9);
    cy.get('[role="alert"]').should('not.exist');
  });

  for (const width of [320, 1280]) {
    it(`fits and is accessible at ${width} px in both languages (NFR3, NFR4)`, () => {
      cy.viewport(width, 800);
      cy.visit(TERMS);
      cy.get('h1').should('be.visible');
      cy.assertNoHorizontalScroll();
      cy.checkSeriousA11y();

      cy.visit('/redaktion/losenord');
      get('password-ask').click();
      checkBoth('language-switch');
      get('password-email').type('nils@example.org{enter}');
      get('password-asked').should('be.visible');
      checkBoth('language-switch');

      cy.then(() => {
        stub.terms = FIRST_TIME;
      });
      cy.visit('/redaktion/texter/ny');
      cy.signInAsContributor();
      get('terms-at-sign-in').should('be.visible');
      checkBoth('language-switch');
      get('terms-accept').click();

      get('edit-headline').type('Därför behövs byn');
      cy.then(() => {
        stub.terms = CHANGED;
      });
      get('save').click();
      get('terms-dialog').should('be.visible');
      cy.assertNoHorizontalScroll();
      cy.checkSeriousA11y();
    });
  }
});
