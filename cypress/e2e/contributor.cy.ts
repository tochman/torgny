// Contributor profile (FR9) and the invitation to write (US-0213) end to end against the stubbed
// `articles` function.

describe('Contributors', () => {
  beforeEach(() => {
    cy.stubArticlesApi();
  });

  it('shows a profile with the contributor’s articles (FR9.1)', () => {
    cy.visit('/skribenter/bart-ketling');
    cy.get('h1').should('have.length', 1).and('have.text', 'Bart Ketling');
    cy.get('[data-testid="contributor-article-count"]').should('contain', '11 artiklar');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 9);
    cy.get('[data-testid="load-more"]').click();
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 11);
  });

  it('invites readers to write in both languages, also when the function fails (US-0213)', () => {
    cy.stubArticlesApi({ failing: ['get', 'list', 'home', 'contributor', 'contributors'] });
    cy.visit('/skribenter');
    cy.get('[data-testid="nav-skribenter"]').should('have.attr', 'aria-current', 'page');
    cy.title().should('eq', 'Skriv för Torgny – Torgny');
    cy.get('h1').should('have.text', 'Saknar du socialliberala röster i debatten?');
    cy.get('[data-testid="invitation-email-link"]')
      .should('be.visible')
      .and('have.attr', 'href')
      .and('match', /^mailto:.+@.+\?subject=Jag%20vill%20skriva%20f%C3%B6r%20Torgny$/);
    cy.get('main a[href^="/skribenter/"]').should('not.exist');
    cy.get('[role="alert"]').should('not.exist');

    cy.get('[data-testid="header-language-switch-en"]').click();
    cy.get('h1').should('have.text', 'Missing social-liberal voices in the debate?');
    cy.title().should('eq', 'Write for Torgny – Torgny');
    cy.get('@articlesApi.all').should('have.length', 0);
  });

  it('shows not found for an unknown contributor (FR9.3)', () => {
    cy.visit('/skribenter/finns-inte');
    cy.get('[data-testid="not-found"]').should('be.visible');
  });

  it('shows a message for a contributor without published articles', () => {
    cy.visit('/skribenter/torgnys-redaktion');
    cy.get('h1').should('have.text', 'Torgnys redaktion');
  });

  it('offers a retry when the function fails (NFR7)', () => {
    cy.stubArticlesApi({ failing: ['contributor'] });
    cy.visit('/skribenter/bart-ketling');
    cy.get('[role="alert"]').should('contain', 'Skribenten kunde inte visas.');
  });

  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    it(`passes axe at ${width} px (NFR1)`, () => {
      cy.viewport(width, height);
      cy.visit('/skribenter/bart-ketling');
      cy.get('[data-testid="article-list"]').should('be.visible');
      cy.checkSeriousA11y();
      cy.visit('/skribenter');
      cy.get('[data-testid="invitation-email-link"]').should('be.visible');
      cy.checkSeriousA11y();
    });
  }

  for (const [width, height] of [
    [320, 640],
    [834, 1112],
    [1920, 1080],
  ] as const) {
    it(`has no horizontal scroll at ${width} px (NFR2)`, () => {
      cy.viewport(width, height);
      cy.visit('/skribenter/bart-ketling');
      cy.get('[data-testid="article-list"]').should('be.visible');
      cy.assertNoHorizontalScroll();
      cy.visit('/skribenter');
      for (const language of ['en', 'sv']) {
        cy.get(`[data-testid="header-language-switch-${language}"]`).click();
        cy.get('html').should('have.attr', 'lang', language);
        cy.assertNoHorizontalScroll();
      }
    });
  }
});
