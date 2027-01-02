/// <reference types="cypress" />

// Stubs the `articles` Supabase Edge Function, so e2e needs no running Supabase.
// The stub runs the real request handler over the sample site data
// (cypress/fixtures/site.ts), so every action answers with the production contract.
import { handleArticlesRequest } from '../../supabase/functions/_shared/articleHandler.ts';
import { SITE, type SiteData } from '../fixtures/site.ts';
import { createClapsStub } from './clapsStub.ts';
import { createInMemoryRepository } from './inMemoryRepository.ts';

type Action =
  | 'get'
  | 'list'
  | 'filters'
  | 'home'
  | 'contributor'
  | 'contributors'
  | 'search_contributors'
  | 'related'
  | 'saved';

export interface StubOptions {
  /** Replace the site data, e.g. with no articles for the empty states. */
  site?: SiteData;
  /** Actions that answer with a server error (NFR7). */
  failing?: Action[];
}

const silentLogger = { error: () => undefined };

Cypress.Commands.add('stubArticlesApi', (options: StubOptions = {}) => {
  const repository = createInMemoryRepository(options.site ?? SITE);
  const failing = new Set(options.failing ?? []);

  cy.intercept('POST', '**/functions/v1/articles', (req) => {
    const body: unknown = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const action = (body as { action?: Action } | null)?.action;
    if (action && failing.has(action)) {
      req.reply({ statusCode: 500, body: { error: 'Internal error.' } });
      return;
    }
    return handleArticlesRequest(body, repository, silentLogger).then((response) => {
      req.reply({ statusCode: response.status, body: response.body });
    });
  }).as('articlesApi');

  // Every article asks for its claps near its end (US-0311).
  const claps = createClapsStub();
  cy.intercept('POST', '**/functions/v1/claps', (req) => {
    const body: unknown = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    req.reply({ statusCode: 200, body: claps(body) });
  }).as('clapsApi');
});

/** Asserts that the page does not scroll sideways (NFR2). */
Cypress.Commands.add('assertNoHorizontalScroll', () => {
  cy.document().then((doc) => {
    const root = doc.documentElement;
    expect(root.scrollWidth, `scrollWidth at ${root.clientWidth}px`).to.be.at.most(root.clientWidth);
  });
});

/** axe with no serious or critical violations (NFR1). */
Cypress.Commands.add('checkSeriousA11y', () => {
  let found: string[] = [];
  // Let entrance animations finish: text that is still fading in has lower contrast.
  cy.document().then((doc) => Promise.all(doc.getAnimations().map((animation) => animation.finished)));
  cy.injectAxe();
  cy.checkA11y(
    undefined,
    { includedImpacts: ['serious', 'critical'] },
    (violations) => {
      // Name each violation and its elements, so a CI log says what to fix.
      found = violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`);
    },
    true,
  );
  cy.then(() => {
    expect(found, 'serious or critical axe violations').to.deep.equal([]);
  });
});

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Stubs POST **\/functions/v1/articles with the sample site data, and **\/functions/v1/claps. */
      stubArticlesApi(options?: StubOptions): Chainable<void>;
      assertNoHorizontalScroll(): Chainable<void>;
      checkSeriousA11y(): Chainable<void>;
    }
  }
}
