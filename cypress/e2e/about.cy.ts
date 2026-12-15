// About page and contact (US-0110, FR3 and FR4) end to end.

describe('About page', () => {
  beforeEach(() => {
    cy.stubArticlesApi();
  });

  it('is linked from the footer and shown in both languages (FR3.1, FR3.3)', () => {
    cy.visit('/eu');
    cy.get('[data-testid="footer-about"]').click();
    cy.location('pathname').should('eq', '/om-torgny');
    cy.window().its('scrollY').should('eq', 0);
    cy.get('h1').should('have.length', 1).and('contain', 'Om Torgny');
    cy.title().should('eq', 'Om Torgny – Torgny');
    cy.get('[data-testid="header-language-switch-en"]').click();
    cy.get('h1').should('contain', 'About Torgny');
    cy.title().should('eq', 'About Torgny – Torgny');
    cy.get('[data-testid="about-contributors-link"]').click();
    cy.location('pathname').should('eq', '/skribenter');
  });

  it('goes to the contact section from "Kontakt", also on the page itself (FR4.1)', () => {
    cy.viewport(390, 844);
    cy.visit('/eu');
    cy.get('[data-testid="footer-contact"]').click();
    cy.location('hash').should('eq', '#kontakt');
    cy.focused().should('have.attr', 'id', 'kontakt');
    cy.get('[data-testid="about-contact-link"]')
      .should('have.attr', 'href')
      .and('match', /^mailto:.+@.+/);

    cy.scrollTo('top');
    cy.get('[data-testid="footer-contact"]').click();
    cy.focused().should('have.attr', 'id', 'kontakt');
    cy.get('#kontakt').then(($section) => {
      const { top, bottom } = $section[0]!.getBoundingClientRect();
      expect(top, 'section in view').to.be.within(-1, 844);
      expect(bottom, 'section in view').to.be.greaterThan(100);
    });
  });

  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    it(`passes axe at ${width} px (NFR1)`, () => {
      cy.viewport(width, height);
      cy.visit('/om-torgny');
      cy.get('[data-testid="about-contact"]').should('exist');
      cy.checkSeriousA11y();
    });
  }

  for (const [width, height] of [
    [320, 640],
    [834, 1112],
    [1280, 800],
    [1920, 1080],
  ] as const) {
    it(`has no horizontal scroll at ${width} px in both languages (NFR2)`, () => {
      cy.viewport(width, height);
      cy.visit('/om-torgny');
      for (const language of ['sv', 'en']) {
        cy.get(`[data-testid="header-language-switch-${language}"]`).click();
        cy.get('html').should('have.attr', 'lang', language);
        cy.assertNoHorizontalScroll();
      }
    });
  }
});
