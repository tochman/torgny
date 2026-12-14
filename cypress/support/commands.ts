/// <reference types="cypress" />

// Stubs the `articles` Supabase Edge Function, so e2e needs no running Supabase.
// `get` answers from the fixtures by slug (404 for anything else); `list` answers with the list fixture.

interface ArticlesRequestBody {
  action?: string;
  slug?: string;
}

const ARTICLE_FIXTURES: Record<string, string> = {
  'europa-behover-en-gemensam-energipolitik': 'article-sv.json',
  'liberal-democracy-needs-better-arguments': 'article-en-minimal.json',
};

Cypress.Commands.add('stubArticlesApi', () => {
  cy.fixture('article-list.json').then((list: unknown) => {
    const fixtures: Record<string, unknown> = {};
    for (const [slug, file] of Object.entries(ARTICLE_FIXTURES)) {
      cy.fixture(file).then((article: unknown) => {
        fixtures[slug] = article;
      });
    }

    cy.intercept('POST', '**/functions/v1/articles', (req) => {
      const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as ArticlesRequestBody;
      if (body.action === 'list') {
        req.reply({ statusCode: 200, body: list });
        return;
      }
      const article = body.slug ? fixtures[body.slug] : undefined;
      if (body.action === 'get' && article) {
        req.reply({ statusCode: 200, body: { article } });
        return;
      }
      req.reply({ statusCode: 404, body: { error: 'Article not found.' } });
    }).as('articlesApi');
  });
});

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Stubs POST **\/functions/v1/articles with the JSON fixtures. */
      stubArticlesApi(): Chainable<void>;
    }
  }
}

export {};
