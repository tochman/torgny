// Homepage (FR6) end to end against the stubbed `articles` function.

const EMPTY_SITE = { contributors: [], articles: [], ads: [] };

describe('Homepage', () => {
  it('fills every module with the newest item of its format (FR6.1, FR6.2)', () => {
    cy.stubArticlesApi();
    cy.visit('/');

    cy.get('h1').should('have.length', 1).and('contain', 'Europas energipolitik kräver nya prioriteringar');
    cy.get('[data-testid="lead-story"]').should('have.attr', 'href', '/articles/europas-energipolitik-kraver-nya-prioriteringar');
    cy.get('[data-testid="big-question-card"]').should('contain', 'Bör EU få ett större ansvar');
    cy.get('[data-testid="opposing-first"]').should('contain', 'Ja, EU måste ta större ansvar');
    cy.get('[data-testid="opposing-second"]').should('contain', 'Nej, försvaret bör vara nationellt');
    cy.get('[data-testid="notice-card"]').should('contain', 'Riksdagen säger ja');
    cy.get('[data-testid="eu-monitor-card"]').should('contain', 'Nya regler för AI');
    cy.get('[data-testid="contributor-card"]').should('contain', 'Bart Ketling').and('contain', '11 artiklar');
    cy.get('[data-testid="ad-card"]').should('contain', 'Annons').and('contain', 'Nordic Energy Group');
    cy.get('[data-testid="follow-coming-soon"]').should('be.disabled');

    cy.get('[data-testid="lead-story"]').click();
    cy.location('pathname').should('eq', '/articles/europas-energipolitik-kraver-nya-prioriteringar');
  });

  it('labels content with orange blocks and black text, never orange text (FR1.3)', () => {
    cy.stubArticlesApi();
    cy.visit('/');
    cy.get('[data-testid="lead-story"] [data-testid="content-label"]')
      .should('have.css', 'background-color', 'rgb(255, 130, 0)')
      .and('have.css', 'color', 'rgb(17, 17, 17)');
  });

  it('shows a message when nothing is published', () => {
    cy.stubArticlesApi({ site: EMPTY_SITE });
    cy.visit('/');
    cy.contains('Inga publicerade artiklar ännu.').should('be.visible');
    cy.get('h1').should('have.length', 1);
  });

  it('offers a retry when the function fails (NFR7)', () => {
    cy.stubArticlesApi({ failing: ['home'] });
    cy.visit('/');
    cy.get('[role="alert"]').should('contain', 'Startsidan kunde inte hämtas.');
    cy.stubArticlesApi();
    cy.get('[data-testid="retry-button"]').click();
    cy.get('[data-testid="lead-story"]').should('be.visible');
  });

  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    it(`passes axe at ${width} px (NFR1)`, () => {
      cy.viewport(width, height);
      cy.stubArticlesApi();
      cy.visit('/');
      cy.get('[data-testid="lead-story"]').should('be.visible');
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
      cy.stubArticlesApi();
      cy.visit('/');
      cy.get('[data-testid="lead-story"]').should('be.visible');
      cy.assertNoHorizontalScroll();
    });
  }
});
