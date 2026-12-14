// Article page (FR7) end to end against the stubbed `articles` function.

const LEAD = 'europas-energipolitik-kraver-nya-prioriteringar';
const EN_SLUG = 'liberal-democracy-needs-better-arguments';

describe('Article page', () => {
  beforeEach(() => {
    cy.stubArticlesApi();
  });

  it('shows hero, byline, reading column and author box (FR7.1–FR7.4)', () => {
    cy.visit(`/articles/${LEAD}`);

    cy.get('h1').should('have.length', 1).and('have.text', 'Europas energipolitik kräver nya prioriteringar');
    cy.get('[data-testid="article-format-label"]').should('have.text', 'Analys');
    cy.get('[data-testid="article-kicker"]').should('contain', 'Europa · Energi');
    cy.get('[data-testid="article-lead-image"]').should('contain', 'Foto: Erik Wilde / CC BY-SA 2.0');
    cy.get('[data-testid="article-contributor-link"]').should('have.attr', 'href', '/skribenter/bart-ketling');
    cy.get('[data-testid="article-date"]').should('have.attr', 'datetime', '2026-12-01T07:00:00Z').and('contain', '1 december 2026');
    cy.get('[data-testid="article-reading-time"]').should('contain', 'min läsning');
    cy.get('[data-testid="article-body"] h2').should('have.text', 'Tre mål som måste mötas');
    cy.get('[data-testid="pull-quote"]').should('contain', 'Den billigaste energin');
    cy.get('[data-testid="article-figure"] figcaption').should('contain', 'Foto: Erik Wilde');
    cy.get('[data-testid="article-body"]').should('have.css', 'font-family').and('match', /Source Serif 4/);
    cy.get('[data-testid="author-box"]').should('contain', 'Om skribenten').and('contain', 'Alla 11 artiklar');

    cy.get('html').should('have.attr', 'lang', 'sv');
    cy.title().should('eq', 'Europas energipolitik kräver nya prioriteringar – Torgny');
    cy.get('link[rel="canonical"]').should('have.attr', 'href', `http://localhost:4173/articles/${LEAD}`);
    cy.get('meta[property="og:locale"]').should('have.attr', 'content', 'sv_SE');
  });

  it('links the two sides of an opposing pair (FR2.5)', () => {
    cy.visit('/articles/ja-eu-maste-ta-storre-ansvar');
    cy.get('[data-testid="article-pair-link"]').should('contain', 'Nej, försvaret bör vara nationellt').click();
    cy.location('pathname').should('eq', '/articles/nej-forsvaret-bor-vara-nationellt');
    cy.get('[data-testid="article-pair-link"]').should('contain', 'Ja, EU måste ta större ansvar');
  });

  it('leaves out missing optional parts and keeps the article language (FR7.5, FR5.2)', () => {
    cy.visit(`/articles/${EN_SLUG}`);
    cy.get('h1').should('contain', 'Liberal democracy');
    cy.get('article').should('have.attr', 'lang', 'en');
    cy.get('html').should('have.attr', 'lang', 'sv');
    cy.get('[data-testid="article-language"]').should('contain', 'Engelska');
    cy.get('[data-testid="article-standfirst"]').should('not.exist');
    cy.get('[data-testid="article-lead-image"]').should('not.exist');
  });

  it('shows the not-found page for unknown and draft slugs (FR7.6)', () => {
    for (const slug of ['finns-inte', 'utkast-som-inte-far-synas']) {
      cy.visit(`/articles/${slug}`);
      cy.get('[data-testid="not-found"]').should('be.visible');
      cy.get('meta[name="robots"]').should('have.attr', 'content', 'noindex');
    }
    cy.get('[data-testid="not-found-home-link"]').click();
    cy.location('pathname').should('eq', '/');
  });

  it('offers a retry when the function fails (NFR7)', () => {
    cy.stubArticlesApi({ failing: ['get'] });
    cy.visit(`/articles/${LEAD}`);
    cy.get('[role="alert"]').should('contain', 'Artikeln kunde inte visas');
  });

  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    it(`passes axe at ${width} px and the skip link moves focus to main (NFR1)`, () => {
      cy.viewport(width, height);
      cy.visit(`/articles/${LEAD}`);
      cy.get('[data-testid="article-headline"]').should('be.visible');
      cy.checkSeriousA11y();
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.focused().should('have.attr', 'data-testid', 'skip-link').click();
      cy.focused().should('have.attr', 'id', 'main');
    });
  }

  for (const [width, height] of [
    [320, 640],
    [834, 1112],
    [1920, 1080],
  ] as const) {
    it(`has no horizontal scroll at ${width} px (NFR2)`, () => {
      cy.viewport(width, height);
      cy.visit(`/articles/${LEAD}`);
      cy.get('[data-testid="article-headline"]').should('be.visible');
      cy.assertNoHorizontalScroll();
    });
  }
});
