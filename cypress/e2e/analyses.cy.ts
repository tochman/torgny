// Analyses from other sites in the editor tool (US-0701, US-0710): what only a real browser can
// show. Receiving them is tested in supabase/functions/_shared/ and supabase/tests/.
import type { EditorialStub } from '../support/editorialStub.ts';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);
const FIRST_ARTICLE = '/redaktion/artiklar/a0000000-0000-4000-8000-000000000001';

describe('Analyses in the editor tool', () => {
  let stub: EditorialStub;

  beforeEach(() => {
    cy.stubArticlesApi();
    cy.stubEditorial().then((made) => {
      stub = made;
    });
  });

  const open = (path: string) => {
    cy.visit(path);
    cy.signInAsEditor();
  };

  it('leads from the menu to a list and on to the text, which can do no harm (FR4, FR5)', () => {
    open('/redaktion');
    get('nav-analyses').click();
    get('analysis-row').should('have.length', 2);
    get('source-read').should('contain.text', 'Riksdagsmonitor lästes senast');
    get('fetch-failure').should('contain.text', '2026-12-12-trasig');
    get('analyses-status').select('withdrawn');
    get('analysis-row').should('have.length', 1);
    get('analyses-status').select('');

    get('analysis-row-link').first().click();
    get('analysis-origin').should('contain.text', 'gjord med AI av Riksdagsmonitor');
    get('analysis-text').should('contain.text', '<script>window.hacked = true</script>');
    get('analysis-text').find('script').should('not.exist');
    cy.window().should('not.have.property', 'hacked');
    get('analysis-text-link').should('have.length', 1);

    get('analysis-language-en').click();
    get('analysis-title').should('have.text', 'Members ask about energy security');
  });

  it('scrolls a wide table in its own frame, which the keyboard reaches (NFR5)', () => {
    cy.viewport(320, 640);
    open('/redaktion/analyser/b0000000-0000-4000-8000-000000000001');
    // The link in the text stands right before the table. Cypress's arrow keys scroll nothing, not
    // even the page, so the scrolling itself is done here by the script.
    get('analysis-text-link').focus();
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused()
      .should('have.attr', 'data-testid', 'analysis-table')
      .should(($frame) => {
        const frame = $frame[0] as HTMLElement;
        expect(frame.scrollWidth).to.be.greaterThan(frame.clientWidth);
      })
      .scrollTo('right');
    get('analysis-table').should(($frame) =>
      expect(($frame[0] as HTMLElement).scrollLeft).to.be.greaterThan(0),
    );
    cy.assertNoHorizontalScroll();
  });

  it('links an article to an analysis and handles its withdrawal (FR6)', () => {
    open(FIRST_ARTICLE);
    get('edit-headline').type(' nu');
    get('add-link').click();
    cy.focused().should('have.attr', 'data-testid', 'chooser-search').type('skolan');
    get('choose-analysis').should('have.length', 1).click();
    get('withdrawal-flag').should('contain.text', 'Riksdagsmonitor har återkallat analysen');
    // What is being written is as it was, and still not saved.
    get('edit-headline').invoke('val').should('match', / nu$/);
    get('save-state').should('have.text', 'Ej sparade ändringar');
    get('save').click();
    get('save-state').should('have.text', 'Sparad');

    get('nav-articles').click();
    get('article-row-flag').should('have.length', 1);
    get('article-row-link').click();
    get('handle-withdrawal').click();
    get('withdrawal-handled').should('contain.text', 'av Anna Ek');
    get('nav-articles').click();
    get('article-row').should('have.length', 1);
    get('article-row-flag').should('not.exist');

    cy.visit('/redaktion/analyser/b0000000-0000-4000-8000-000000000002');
    get('analysis-withdrawn').should('contain.text', 'En siffra var fel.');
    get('analysis-article-link').should('have.length', 1);
    cy.then(() => {
      const names = stub.calls.map(({ name }) => name);
      expect(names.filter((name) => name === 'editorial_link_analysis')).to.have.length(1);
      expect(names.filter((name) => name === 'editorial_publish')).to.have.length(0);
    });
  });

  for (const [width, height] of [
    [320, 640],
    [834, 1112],
    [1280, 800],
    [1920, 1080],
  ] as const) {
    it(`fits and is accessible at ${width} px in both languages (NFR5)`, () => {
      const check = () => {
        for (const language of ['en', 'sv']) {
          get(`language-switch-${language}`).click();
          cy.get('html').should('have.attr', 'lang', language);
          cy.assertNoHorizontalScroll();
          cy.checkSeriousA11y();
        }
      };
      cy.viewport(width, height);
      open('/redaktion/analyser');
      get('analysis-row').should('have.length', 2);
      check();
      get('analysis-row-link').first().click();
      get('analysis-text').should('be.visible');
      check();
      get('to-analyses').click();
      get('analysis-row-link').last().click();
      get('analysis-withdrawn').should('be.visible');
      check();

      get('nav-articles').click();
      get('article-row-link').click();
      get('add-link').click();
      get('choose-analysis').should('have.length', 2);
      check();
      get('choose-analysis').last().click();
      get('withdrawal-flag').should('be.visible');
      check();
      get('nav-articles').click();
      get('article-row-flag').should('be.visible');
      check();
    });
  }
});
