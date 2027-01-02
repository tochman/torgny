// Claps at the end of an article (US-0311) end to end against a stand-in for the `claps` function.
import { SITE_WITH_TRANSLATION, TRANSLATION } from '../fixtures/site.ts';

const LEAD = 'europas-energipolitik-kraver-nya-prioriteringar';
const CLAPS = '**/functions/v1/claps';
const { SPACE, TAB, ESC } = Cypress.Keyboard.Keys;

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);

function openEnd(slug = LEAD) {
  cy.visit(`/articles/${slug}`);
  get('author-box').scrollIntoView();
  get('claps-button').scrollIntoView();
}

/** The calls that save claps. */
const savedCalls = () =>
  cy
    .get<{ request: { body: Record<string, unknown> } }[]>('@clapsApi.all')
    .then((calls) =>
      calls.map(({ request }) => request.body).filter(({ action }) => action === 'save'),
    );

describe('Claps', () => {
  beforeEach(() => {
    cy.stubArticlesApi({ site: SITE_WITH_TRANSLATION });
  });

  it('claps and takes back with the keyboard alone (FR1, NFR4)', () => {
    openEnd();
    get('claps-total').should('contain', '128 applåder');
    get('claps-bubble').should('not.exist');
    get('claps-button').focus();
    cy.press(SPACE);
    cy.press(SPACE);
    cy.press(SPACE);
    get('claps-bubble-text').should('have.text', '+3');
    get('claps-total').should('contain', '131 applåder');
    get('claps-status').should('have.text', 'Du har gett 3 av 50 applåder.');
    savedCalls().then((calls) => {
      expect(calls).to.have.length(1);
      expect(calls[0]).to.include({ claps: 3 });
    });

    cy.press(ESC);
    get('claps-bubble').should('not.exist');
    cy.focused().should('have.attr', 'data-testid', 'claps-button');
    cy.press(SPACE);
    cy.press(TAB);
    cy.focused().should('have.attr', 'data-testid', 'claps-undo');
    cy.press(SPACE);
    cy.focused().should('have.attr', 'data-testid', 'claps-button');
    get('claps-total').should('contain', '128 applåder');
    get('claps-status').should('have.text', 'Dina applåder är borttagna.');
    cy.window().its('localStorage').invoke('getItem', 'torgny.claps').should('eq', '{}');
  });

  it('remembers the claps when the reader leaves before they are sent (FR1.5, FR3.1)', () => {
    openEnd();
    get('claps-button').click();
    get('claps-button').click();
    cy.reload();
    get('author-box').scrollIntoView();
    get('claps-own-mark').should('exist');
    get('claps-total').should('contain', '130 applåder');
    savedCalls().should('have.length', 1);
  });

  for (const [name, reply] of [
    ['fails', { statusCode: 500, body: { error: 'internal' } }],
    ['never answers', { statusCode: 200, body: {}, delay: 600_000 }],
  ] as const) {
    it(`shows the whole article when the call for claps ${name} (NFR3)`, () => {
      cy.intercept('POST', CLAPS, reply).as('claps');
      cy.visit(`/articles/${LEAD}`);
      get('author-box').scrollIntoView();
      get('article-body').should('be.visible');
      get('save-article-button').should('be.visible');
      get('related-content').should('exist');
      get('claps').should('not.exist');
    });
  }

  for (const [width, height] of [
    [320, 640],
    [834, 1112],
    [1280, 800],
    [1920, 1080],
  ] as const) {
    it(`fits and is accessible at ${width} px in both languages (NFR4, NFR5)`, () => {
      cy.viewport(width, height);
      for (const [slug, language] of [
        [LEAD, 'sv'],
        [TRANSLATION.slug, 'en'],
      ] as const) {
        openEnd(slug);
        get(`header-language-switch-${language}`).click();
        cy.get('html').should('have.attr', 'lang', language);
        get('claps-button').scrollIntoView();
        cy.checkSeriousA11y();

        // The longest text that the bubble can have, beside "Ångra".
        get('claps-button').click();
        get('claps-status').should('not.be.empty');
        cy.intercept('POST', CLAPS, { body: { outcome: 'limit' } });
        get('claps-button').click();
        get('claps-bubble-text').should('contain', language === 'sv' ? 'nätverk' : 'network');
        for (const testId of ['claps-button', 'claps-undo']) {
          get(testId).then(([element]) => {
            const { width: wide, height: high } = element!.getBoundingClientRect();
            expect(Math.min(wide, high), testId).to.be.at.least(44);
          });
        }
        get('claps-bubble').then(([element]) => {
          const { left, right } = element!.getBoundingClientRect();
          expect(left).to.be.at.least(0);
          expect(right).to.be.at.most(width);
        });
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
        get('claps-button').scrollIntoView({ offset: { top: -300, left: 0 } });
        cy.screenshot(`claps-${width}-${language}`, { capture: 'viewport' });
        cy.stubArticlesApi({ site: SITE_WITH_TRANSLATION });
      }
    });
  }
});
