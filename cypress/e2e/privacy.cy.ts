// The privacy policy (US-1002) end to end: finding it, reading it in both languages, and its layout.

const POLICY = '/integritetspolicy';

describe('Privacy policy', () => {
  beforeEach(() => {
    // The page asks for nothing, so it is whole also when the content service fails (FR1.4).
    cy.stubArticlesApi({ failing: ['get', 'list', 'filters', 'home', 'contributor'] });
  });

  it('is reached from the invitation, in both languages, when the service fails (FR1.4, FR2.2)', () => {
    cy.visit('/skribenter');
    cy.get('[data-testid="invitation-privacy-link"]')
      .should('have.text', 'Så hanterar vi dina uppgifter')
      .click();
    cy.location('pathname').should('eq', POLICY);
    cy.window().its('scrollY').should('eq', 0);
    cy.get('h1').should('have.length', 1).and('have.text', 'Integritetspolicy');
    cy.title().should('eq', 'Integritetspolicy – Torgny');
    cy.get('[data-testid="privacy-page"] h2').should('have.length', 12);
    cy.get('[data-testid="privacy-page"]').should('contain', 'Version 5, gäller från');
    cy.get('[data-testid="text-imy-link"]').should('have.attr', 'href', 'https://www.imy.se');

    cy.get('[data-testid="header-language-switch-en"]').click();
    cy.get('h1').should('have.text', 'Privacy policy');
    cy.title().should('eq', 'Privacy policy – Torgny');
    cy.get('[data-testid="privacy-page"] h2').should('have.length', 12);
    cy.get('[data-testid="privacy-page"]').should('contain', 'Version 5, applies from');
    cy.get('[role="alert"]').should('not.exist');
    cy.get('@articlesApi.all').should('have.length', 0);
  });

  it('is reached from the footer, and from the menu on a small screen (FR2.1)', () => {
    cy.viewport(390, 844);
    cy.visit('/skribenter');
    cy.get('[data-testid="footer-privacy"]').click();
    cy.location('pathname').should('eq', POLICY);

    cy.visit('/skribenter');
    cy.get('[data-testid="menu-button"]').click();
    cy.get('[data-testid="menu-privacy"]').click();
    cy.location('pathname').should('eq', POLICY);
    cy.get('[data-testid="site-menu"]').should('not.be.visible');
  });

  for (const [width, height] of [
    [320, 640],
    [834, 1112],
    [1920, 1080],
  ] as const) {
    it(`is accessible and has no horizontal scroll at ${width} px in both languages (NFR2)`, () => {
      cy.viewport(width, height);
      cy.visit(POLICY);
      for (const language of ['en', 'sv']) {
        cy.get(`[data-testid="header-language-switch-${language}"]`).click();
        cy.get('html').should('have.attr', 'lang', language);
        cy.get('h1').should('be.visible');
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
      }
    });
  }
});
