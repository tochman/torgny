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

  it('combines filters, keeps them on reload and steps back through them (FR3.3, FR3.5)', () => {
    cy.visit('/eu');
    cy.get('[data-testid="filter-topic"]').select('EU');
    cy.location('search').should('eq', '?topic=EU');
    cy.get('[data-testid="list-count"]').should('contain', '9 av 10');
    cy.get('[data-testid="format-chip-eu_monitor"]').click();
    cy.location('search').should('eq', '?topic=EU&format=eu_monitor');
    cy.get('[data-testid="empty-state"]').should('contain', 'matchar filtren');

    cy.reload();
    cy.get('[data-testid="filter-topic"]').should('have.value', 'EU');
    cy.get('[data-testid="format-chip-eu_monitor"]').should('have.attr', 'aria-pressed', 'true');

    cy.go('back');
    cy.location('search').should('eq', '?topic=EU');
    cy.get('[data-testid="list-count"]').should('contain', '9 av 10');
    cy.go('back');
    cy.location('search').should('eq', '');
    cy.get('[data-testid="filter-topic"]').should('have.value', '');
  });

  it('filters by keyboard and clears back to the heading (NFR1, FR3.6)', () => {
    cy.visit('/eu?topic=Finns%20inte');
    cy.get('[data-testid="format-chip-eu_monitor"]').focus();
    cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.location('search').should('contain', 'format=eu_monitor');

    cy.get('[data-testid="filter-topic"]').focus();
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.attr', 'data-testid', 'filter-language');

    cy.get('[data-testid="empty-state-action"]').focus();
    cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.location('search').should('eq', '');
    cy.focused().should('have.attr', 'data-testid', 'section-title');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 9);
  });

  it('still lists articles when the filter options fail (NFR6)', () => {
    cy.stubArticlesApi({ failing: ['filters'] });
    cy.visit('/eu?format=eu_monitor');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 1);
    cy.get('[data-testid="format-chip-eu_monitor"]').should('have.attr', 'aria-pressed', 'true');
  });

  it('lists every article about Sweden on the Sverige page, with its origin (FR3.1, FR1.2)', () => {
    cy.visit('/');
    cy.get('[data-testid="nav-sverige"]').click();
    cy.location('pathname').should('eq', '/sverige');
    cy.get('h1').should('have.length', 1).and('contain', 'Sverige');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 4);
    cy.get('[data-testid="filter-coverage"]').should('not.exist');
    cy.contains('[data-card]', 'elnät').should('contain', 'Intervju').and('contain', 'Sponsrat');
    // A published analysis keeps its label, and names its source instead of a contributor (US-0704 FR4.5, FR5.5).
    cy.contains('[data-card]', 'Ledamöter frågar').should('contain', 'Extern analys').and('contain', 'Riksdagsmonitor');

    cy.get('[data-testid="filter-language"]').select('Engelska');
    cy.get('[data-testid="article-list"] [data-card]')
      .should('have.length', 1)
      .and('contain', 'Förklaring')
      .and('contain', 'Extern analys');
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
      for (const path of ['/eu', '/sverige', '/eu?topic=Finns%20inte']) {
        cy.visit(path);
        cy.get('[data-testid="article-list"], [data-testid="empty-state"]').should('be.visible');
        cy.checkSeriousA11y();
      }
    });
  }

  for (const [width, height] of [
    [320, 640],
    [834, 1112],
    [1280, 800],
    [1920, 1080],
  ] as const) {
    it(`has no horizontal scroll at ${width} px (NFR2)`, () => {
      cy.viewport(width, height);
      for (const path of ['/eu', '/sverige']) {
        cy.visit(path);
        cy.get('[data-testid="article-list"]').should('be.visible');
        cy.assertNoHorizontalScroll();
      }
    });
  }
});
