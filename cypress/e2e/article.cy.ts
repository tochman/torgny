// US-0101 Read editorial articles — end-to-end (NFR2). The edge function is stubbed.

const SV_SLUG = 'europa-behover-en-gemensam-energipolitik';
const EN_SLUG = 'liberal-democracy-needs-better-arguments';

describe('US-0101 Read editorial articles', () => {
  beforeEach(() => {
    cy.stubArticlesApi();
  });

  it('lists articles on the home page and opens one at its stable slug URL (FR1.1)', () => {
    cy.visit('/');
    cy.get('[data-testid="article-list-link"]').should('have.length', 2);
    cy.contains('[data-testid="article-list-link"]', 'Europa behöver en gemensam energipolitik').click();

    cy.location('pathname').should('eq', `/articles/${SV_SLUG}`);
    cy.get('[data-testid="article-headline"]').should(
      'have.text',
      'Europa behöver en gemensam energipolitik',
    );

    // The stable URL also works when opened directly.
    cy.visit(`/articles/${SV_SLUG}`);
    cy.get('[data-testid="article-headline"]').should('be.visible');
  });

  it('shows every article field, the editorial label and the language (FR1.2–FR1.4)', () => {
    cy.visit(`/articles/${SV_SLUG}`);

    cy.get('h1').should('have.length', 1);
    cy.get('[data-testid="article-headline"]').should('contain', 'Europa behöver');
    cy.get('[data-testid="article-standfirst"]').should('contain', 'När priserna skenar');
    cy.get('[data-testid="article-byline"]').should('contain', 'Torgnys redaktion');
    cy.get('[data-testid="article-date"]')
      .should('have.attr', 'datetime', '2026-12-01T07:00:00Z')
      .and('contain', '1 december 2026');
    cy.get('[data-testid="article-topic"]').should('have.text', 'Europa');
    cy.get('[data-testid="article-body"] p').should('have.length', 3);
    cy.get('[data-testid="origin-label"]')
      .should('have.attr', 'data-origin', 'editorial')
      .and('have.css', 'text-transform', 'uppercase')
      .and('contain', 'Ledare');

    cy.get('html').should('have.attr', 'lang', 'sv');
    cy.title().should('eq', 'Europa behöver en gemensam energipolitik – Torgny');
    cy.get('link[rel="canonical"]').should(
      'have.attr',
      'href',
      `http://localhost:4173/articles/${SV_SLUG}`,
    );
    cy.get('meta[property="og:locale"]').should('have.attr', 'content', 'sv_SE');
  });

  it('leaves out missing optional fields entirely (FR1.5)', () => {
    cy.visit(`/articles/${EN_SLUG}`);

    cy.get('[data-testid="article-headline"]').should('contain', 'Liberal democracy');
    cy.get('html').should('have.attr', 'lang', 'en');
    cy.get('[data-testid="origin-label"]').should('contain', 'Editorial');
    cy.get('[data-testid="article-standfirst"]').should('not.exist');
    cy.get('[data-testid="article-topic"]').should('not.exist');
    cy.get('[data-testid="article-lead-image"]').should('not.exist');
    cy.get('article img').should('not.exist');
  });

  it('shows the not-found page with a link home for an unknown slug (FR1.6)', () => {
    cy.visit('/articles/finns-inte');

    cy.wait('@articlesApi').its('response.statusCode').should('eq', 404);
    cy.get('[data-testid="not-found"]').should('be.visible');
    cy.get('meta[name="robots"]').should('have.attr', 'content', 'noindex');
    cy.get('[data-testid="not-found-home-link"]').click();
    cy.location('pathname').should('eq', '/');
  });

  it('has no horizontal scroll at 360 px and 1280 px (NFR3)', () => {
    const viewports: Array<[number, number]> = [
      [360, 740],
      [1280, 800],
    ];
    for (const [width, height] of viewports) {
      cy.viewport(width, height);
      cy.visit(`/articles/${SV_SLUG}`);
      cy.get('[data-testid="article-headline"]').should('be.visible');
      cy.document().then((doc) => {
        const root = doc.documentElement;
        expect(root.scrollWidth, `scrollWidth at ${width}px`).to.be.at.most(root.clientWidth);
      });
    }
  });

  it('passes axe (serious/critical) and the skip link moves focus to main (NFR4)', () => {
    cy.visit(`/articles/${SV_SLUG}`);
    cy.get('[data-testid="article-headline"]').should('be.visible');

    cy.injectAxe();
    cy.checkA11y(undefined, { includedImpacts: ['serious', 'critical'] });

    cy.get('header').should('exist');
    cy.get('main').should('exist');
    cy.get('main article').should('exist');

    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.attr', 'data-testid', 'skip-link').click();
    cy.focused().should('have.attr', 'id', 'main');
  });
});
