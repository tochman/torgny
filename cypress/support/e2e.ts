import 'cypress-axe';
import './commands';
import './editorialStub';
import { QUESTION_VERSION, STATISTICS_STORAGE_KEY } from '../../src/lib/statisticsChoice.ts';

// The tests' browser asks for Swedish: in CI it asks for English, which would give an English site on a
// first visit (US-0104 FR1.2). A test can set its own languages in onBeforeLoad.
Cypress.on('window:before:load', (win) => {
  if (Object.hasOwn(win.navigator, 'languages')) return;
  Object.defineProperty(win.navigator, 'languages', { configurable: true, value: ['sv-SE', 'sv'] });
});

// Every visitor but those in statistics.cy.ts has already said no to statistics, so that the question does not
// lie over what a test clicks (US-1014).
Cypress.on('window:before:load', (win) => {
  if (Cypress.spec.name === 'statistics.cy.ts') return;
  win.localStorage.setItem(
    STATISTICS_STORAGE_KEY,
    JSON.stringify({ answer: 'no', date: new Date().toISOString(), version: QUESTION_VERSION }),
  );
});

// No test reaches Google (US-1014 NFR6): an empty script, and an answer to everything it could send.
beforeEach(() => {
  cy.intercept(
    { hostname: 'www.googletagmanager.com' },
    { headers: { 'content-type': 'text/javascript' }, body: '' },
  ).as('googleScript');
  cy.intercept({ hostname: /(?:^|\.)google-analytics\.com$/ }, { statusCode: 204 }).as(
    'googleEvents',
  );
});
