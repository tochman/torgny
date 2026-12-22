// Search page (US-0502, FR2) end to end against the stubbed `articles` function.
import { SITE_WITH_TRANSLATION, TRANSLATION } from '../fixtures/site.ts';

const NO_HITS = `/sok?q=${'ingentingalls'.repeat(7)}&language=en`;

describe('Search page', () => {
  beforeEach(() => {
    cy.stubArticlesApi();
  });

  it('searches from the header with the keyboard, filters, reloads and goes back (FR2.1–FR2.8)', () => {
    cy.visit('/');
    cy.get('[data-testid="lead-story"]').should('be.visible');
    cy.get('[data-testid="header-search"]').focus();
    cy.press(Cypress.Keyboard.Keys.ENTER);
    cy.location('pathname').should('eq', '/sok');
    cy.get('[data-testid="search-input"]').type('energi{enter}');
    cy.location('search').should('eq', '?q=energi');
    cy.get('[data-testid="search-contributor"]')
      .should('have.length', 1)
      .and('contain', 'Bart Ketling');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 3);
    // A hit in the headline ranks above a hit in the topic, although it is older than one of them.
    cy.get('[data-testid="article-list"] [data-card]')
      .first()
      .should('contain', 'Europas energipolitik');
    cy.get('[data-testid="search-count"]').should('have.text', '3 artiklar matchar ”energi”');
    cy.get('[data-testid="search-input"]').should('have.focus');

    cy.get('[data-testid="format-chip-column"]').click();
    cy.location('search').should('eq', '?q=energi&format=column');
    cy.get('[data-testid="search-count"]').should('have.text', '1 artikel matchar ”energi”');

    cy.reload();
    cy.get('[data-testid="search-input"]').should('have.value', 'energi');
    cy.get('[data-testid="format-chip-column"]').should('have.attr', 'aria-pressed', 'true');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 1);

    cy.go('back');
    cy.location('search').should('eq', '?q=energi');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 3);
    cy.go('back');
    cy.location('search').should('eq', '');
    cy.get('[data-testid="search-input"]').should('have.value', '');
    cy.get('[data-testid="article-list"]').should('not.exist');
  });

  it('loads more than nine hits (FR2.8)', () => {
    cy.visit('/sok?q=ketling');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 9);
    cy.get('[data-testid="load-more"]').click();
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 11);
    cy.focused().should('have.attr', 'data-card');
  });

  it('keeps the text when nothing is found, and clears the filters (FR2.9)', () => {
    cy.visit('/sok?q=energi&language=en');
    cy.get('[data-testid="empty-state"]').should('contain', 'Inga artiklar matchar ”energi”');
    cy.get('[data-testid="search-input"]').should('have.value', 'energi');
    cy.get('[data-testid="empty-state-action"]').click();
    cy.location('search').should('eq', '?q=energi');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 3);
  });

  it('asks for at least two characters (FR2.10)', () => {
    cy.visit('/sok');
    cy.get('[data-testid="search-input"]').type('e{enter}');
    cy.get('[data-testid="search-hint"]').should('have.text', 'Skriv minst 2 tecken.');
    cy.get('[data-testid="article-list"]').should('not.exist');
  });

  it('offers a retry when the search fails, and manages without contributors (NFR7)', () => {
    cy.stubArticlesApi({ failing: ['search_contributors'] });
    cy.visit('/sok?q=energi');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 3);
    cy.stubArticlesApi({ failing: ['list'] });
    cy.visit('/sok?q=energi');
    cy.get('[role="alert"]').should('contain', 'Artiklarna kunde inte hämtas.');
    cy.stubArticlesApi();
    cy.get('[data-testid="retry-button"]').click();
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 3);
  });

  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    it(`passes axe at ${width} px (NFR1)`, () => {
      cy.viewport(width, height);
      for (const [path, ready] of [
        ['/sok', 'search-form'],
        ['/sok?q=e', 'search-hint'],
        ['/sok?q=energi', 'article-list'],
        [NO_HITS, 'empty-state'],
      ] as const) {
        cy.visit(path);
        cy.get(`[data-testid="${ready}"]`).should('be.visible');
        cy.checkSeriousA11y();
      }
    });
  }

  it('shows two language versions as one hit, with a link to the other one (US-0103 FR4)', () => {
    const other = '[data-testid="article-card-other-language"]';
    cy.stubArticlesApi({ site: SITE_WITH_TRANSLATION });
    cy.visit('/sok?q=energi&language=en');
    cy.get('[data-testid="article-list"] [data-card]')
      .should('have.length', 1)
      .and('contain', TRANSLATION.headline);
    cy.get(other).should('contain', 'Läs artikeln på svenska');

    cy.visit('/sok?q=energi');
    // As many as without the translation: the two are one.
    cy.get('[data-testid="search-count"]').should('have.text', '3 artiklar matchar ”energi”');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 3);
    cy.get(other)
      .should('have.length', 1)
      .and('contain', 'Read the article in English')
      .and('have.attr', 'hreflang', 'en')
      .click();
    cy.location('pathname').should('eq', `/articles/${TRANSLATION.slug}`);
  });

  for (const [width, height] of [
    [320, 640],
    [834, 1112],
    [1280, 800],
    [1920, 1080],
  ] as const) {
    it(`fits and is accessible with a link to the other language at ${width} px (US-0103 NFR2, NFR3)`, () => {
      cy.viewport(width, height);
      cy.stubArticlesApi({ site: SITE_WITH_TRANSLATION });
      cy.visit('/sok?q=energi');
      for (const language of ['en', 'sv']) {
        cy.get(`[data-testid="header-language-switch-${language}"]`).click();
        cy.get('html').should('have.attr', 'lang', language);
        cy.get('[data-testid="article-card-other-language"]').scrollIntoView().should('be.visible');
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
      }
    });

    it(`has no horizontal scroll or overlap at ${width} px in both languages (NFR2)`, () => {
      cy.viewport(width, height);
      for (const [path, ready] of [
        ['/sok?q=energi', 'article-list'],
        [NO_HITS, 'empty-state'],
      ] as const) {
        cy.visit(path);
        for (const language of ['sv', 'en']) {
          cy.get(`[data-testid="header-language-switch-${language}"]`).click();
          cy.get('html').should('have.attr', 'lang', language);
          cy.get(`[data-testid="${ready}"]`).should('be.visible');
          cy.assertNoHorizontalScroll();
          cy.get('[data-testid="search-input"]').then(($input) => {
            const input = $input[0]!.getBoundingClientRect();
            const button = Cypress.$('[data-testid="search-submit"]')[0]!.getBoundingClientRect();
            expect(button.left, 'button after the field').to.be.at.least(input.right);
            expect(button.right, 'button inside the page').to.be.at.most(width);
            expect(input.width, 'field width').to.be.at.least(120);
          });
        }
      }
    });
  }
});
