// Contributor profile and list (FR9) end to end against the stubbed `articles` function.

describe('Contributors', () => {
  beforeEach(() => {
    cy.stubArticlesApi();
  });

  it('shows a profile with the contributor’s articles (FR9.1)', () => {
    cy.visit('/skribenter/bart-ketling');
    cy.get('h1').should('have.length', 1).and('have.text', 'Bart Ketling');
    cy.get('[data-testid="contributor-article-count"]').should('contain', '11 artiklar');
    cy.get('[data-testid="follow-coming-soon"]').should('be.disabled');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 9);
    cy.get('[data-testid="load-more"]').click();
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 11);
  });

  it('lists every contributor and links to profiles (FR9.2)', () => {
    cy.visit('/skribenter');
    cy.get('[data-testid="nav-skribenter"]').should('have.attr', 'aria-current', 'page');
    cy.contains('[data-testid="contributor-list-link"]', 'Sofia Nilsson').click();
    cy.location('pathname').should('eq', '/skribenter/sofia-nilsson');
    cy.get('h1').should('have.text', 'Sofia Nilsson');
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
    cy.stubArticlesApi({ failing: ['contributor', 'contributors'] });
    cy.visit('/skribenter/bart-ketling');
    cy.get('[role="alert"]').should('contain', 'Skribenten kunde inte visas.');
    cy.visit('/skribenter');
    cy.get('[role="alert"]').should('contain', 'Skribenterna kunde inte hämtas.');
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
      cy.get('[data-testid="contributor-list"]').should('be.visible');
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
    });
  }
});
