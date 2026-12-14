// Section pages (FR8) end to end against the stubbed `articles` function.

describe('Section page', () => {
  beforeEach(() => {
    cy.stubArticlesApi();
  });

  it('shows 9 articles, then more on "Visa fler artiklar" with focus on the first new card (FR8.1, FR8.3)', () => {
    cy.visit('/eu');
    cy.get('h1').should('have.length', 1).and('contain', 'EU');
    cy.get('[data-testid="nav-eu"]').should('have.attr', 'aria-current', 'page');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 9);
    cy.get('[data-testid="list-count"]').invoke('text').should('match', /^9 av 1[0-9] artiklar visas$/);

    cy.get('[data-testid="load-more"]').click();
    cy.get('[data-testid="article-list"] [data-card]').should('have.length.greaterThan', 9);
    cy.focused().should('have.attr', 'data-card');
    cy.get('[data-testid="load-more"]').should('not.exist');
  });

  it('filters by format and keeps the filter in the address (FR8.2)', () => {
    cy.visit('/eu');
    cy.get('[data-testid="format-chip-eu_monitor"]').click();
    cy.location('search').should('eq', '?format=eu_monitor');
    cy.get('[data-testid="format-chip-eu_monitor"]').should('have.attr', 'aria-pressed', 'true');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 1).and('contain', 'Nya regler för AI');

    cy.reload();
    cy.get('[data-testid="format-chip-eu_monitor"]').should('have.attr', 'aria-pressed', 'true');
  });

  it('explains an empty filter and offers "Visa alla" (FR8.4)', () => {
    cy.visit('/politik?format=big_question');
    cy.get('[data-testid="empty-state"]').should('contain', 'Inga');
    cy.get('[data-testid="empty-state-action"]').click();
    cy.location('search').should('eq', '');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length.at.least', 1);
  });

  it('explains an empty section', () => {
    cy.visit('/ideer');
    cy.get('[data-testid="empty-state"]').should('contain', 'Inga artiklar inom Idéer ännu');
  });

  it('offers a retry when the function fails (NFR7)', () => {
    cy.stubArticlesApi({ failing: ['list'] });
    cy.visit('/analys');
    cy.get('[role="alert"]').should('contain', 'Artiklarna kunde inte hämtas.');
  });

  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    it(`passes axe at ${width} px (NFR1)`, () => {
      cy.viewport(width, height);
      cy.visit('/eu');
      cy.get('[data-testid="article-list"]').should('be.visible');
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
      cy.visit('/eu');
      cy.get('[data-testid="article-list"]').should('be.visible');
      cy.assertNoHorizontalScroll();
    });
  }
});
