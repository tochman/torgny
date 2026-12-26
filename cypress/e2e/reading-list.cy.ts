// The reading list (US-0106) end to end against the stubbed `articles` function.
import { SITE_WITH_TRANSLATION, type SiteData, TRANSLATION } from '../fixtures/site.ts';

const LEAD = 'europas-energipolitik-kraver-nya-prioriteringar';
const LEAD_HEADLINE = 'Europas energipolitik kräver nya prioriteringar';
const NOTICE = 'riksdagen-sager-ja-till-starkt-forsvarsformaga';

/** The site after an editor has unpublished these articles. */
const without = (...slugs: string[]): SiteData => ({
  ...SITE_WITH_TRANSLATION,
  articles: SITE_WITH_TRANSLATION.articles.map((row) =>
    slugs.includes(row.slug) ? { ...row, status: 'draft' } : row,
  ),
});

function save(slug: string) {
  cy.visit(`/articles/${slug}`);
  cy.get('[data-testid="save-article-button"]').scrollIntoView().click();
  cy.get('[data-testid="save-article-button"]').should('have.attr', 'aria-pressed', 'true');
}

function switchTo(language: 'sv' | 'en') {
  cy.get(`[data-testid="header-language-switch-${language}"]`).click();
  cy.get('html').should('have.attr', 'lang', language);
}

describe('Reading list', () => {
  beforeEach(() => {
    cy.stubArticlesApi({ site: SITE_WITH_TRANSLATION });
  });

  it('saves an article, finds it again after a reload, and removes it (FR1, FR2)', () => {
    save(NOTICE);
    save(LEAD);
    cy.get('[data-testid="save-article-list-link"]').click();
    cy.location('pathname').should('eq', '/laslista');
    cy.reload();
    cy.get('[data-testid="article-card"]').should('have.length', 2);
    cy.get('[data-testid="article-card"]').first().should('contain', LEAD_HEADLINE);
    cy.get('meta[name="robots"]').should('have.attr', 'content', 'noindex');

    cy.get('[data-testid="reading-list-remove"]').first().click();
    cy.get('[data-testid="article-card"]').should('have.length', 1);
    cy.focused().should('have.attr', 'data-testid', 'reading-list-remove');
    cy.focused().click();
    cy.focused().should('have.attr', 'data-testid', 'reading-list-title');
    cy.get('[data-testid="empty-state"]').should('be.visible');

    cy.visit(`/articles/${LEAD}`);
    cy.get('[data-testid="save-article-button"]').should('have.attr', 'aria-pressed', 'false');
  });

  it('is one article in two languages, and opens the one that the reader reads (FR3)', () => {
    save(LEAD);
    cy.visit('/laslista');
    switchTo('en');
    cy.get('[data-testid="article-card"]')
      .should('have.length', 1)
      .and('contain', TRANSLATION.headline)
      .click();
    cy.location('pathname').should('eq', `/articles/${TRANSLATION.slug}`);
    cy.get('[data-testid="save-article-button"]')
      .should('have.attr', 'aria-pressed', 'true')
      .click();
    cy.visit('/laslista');
    cy.get('[data-testid="empty-state"]').should('be.visible');
  });

  it('opens the other language, and then explains that the article is not available (FR3.4, FR4)', () => {
    save(LEAD);
    cy.stubArticlesApi({ site: without(LEAD) });
    cy.visit('/laslista');
    cy.get('[data-testid="article-card"]').should(
      'have.attr',
      'href',
      `/articles/${TRANSLATION.slug}`,
    );

    cy.stubArticlesApi({ site: without(LEAD, TRANSLATION.slug) });
    cy.reload();
    cy.get('[data-testid="reading-list-unavailable"]')
      .should('contain', TRANSLATION.headline)
      .and('contain', 'Artikeln är inte tillgänglig just nu.')
      .find('a, img')
      .should('not.exist');
    cy.get('[data-testid="reading-list-remove"]').click();
    cy.get('[data-testid="empty-state"]').should('be.visible');
  });

  it('keeps everything when the articles cannot be fetched (FR2.6)', () => {
    save(LEAD);
    cy.stubArticlesApi({ site: SITE_WITH_TRANSLATION, failing: ['saved'] });
    cy.visit('/laslista');
    cy.get('[role="alert"]').should('contain', 'Artiklarna kunde inte hämtas.');
    cy.stubArticlesApi({ site: SITE_WITH_TRANSLATION });
    cy.get('[data-testid="retry-button"]').click();
    cy.get('[data-testid="article-card"]').should('have.length', 1);
  });

  for (const [width, height] of [
    [320, 640],
    [834, 1112],
    [1280, 800],
    [1920, 1080],
  ] as const) {
    it(`fits and is accessible at ${width} px in both languages (NFR3, NFR4)`, () => {
      cy.viewport(width, height);
      cy.visit('/laslista');
      cy.get('[data-testid="empty-state"]').should('be.visible');
      cy.checkSeriousA11y();

      save(NOTICE);
      save(LEAD);
      for (const language of ['en', 'sv'] as const) {
        switchTo(language);
        cy.get('[data-testid="save-article-button"]').scrollIntoView().should('be.visible');
        cy.get('[data-testid="save-article-button"]').invoke('outerHeight').should('be.gte', 44);
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
      }

      cy.stubArticlesApi({ site: without(NOTICE) });
      cy.visit('/laslista');
      for (const language of ['en', 'sv'] as const) {
        switchTo(language);
        cy.get('[data-testid="article-card"]').should('be.visible');
        cy.get('[data-testid="reading-list-unavailable"]').scrollIntoView().should('be.visible');
        cy.get('[data-testid="reading-list-remove"]')
          .first()
          .invoke('outerHeight')
          .should('be.gte', 44);
        cy.get('[data-testid="footer-reading-list"]').scrollIntoView().should('be.visible');
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
      }
    });
  }
});
