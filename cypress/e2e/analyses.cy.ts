// Analyses from other sites in the editor tool (US-0701, US-0710, US-0704): what only a real browser can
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
    // Source analysis starts closed, and stays open once opened (US-0613 FR3.3, FR3.4).
    get('section-sources-toggle').click();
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

  it('goes from a decision to a published analysis, with the source as its author (US-0704 FR1, FR3, FR4)', () => {
    open('/redaktion/analyser/b0000000-0000-4000-8000-000000000001');
    get('analysis-not-approved').should('be.visible');
    get('reference-count').should('contain.text', 'Utan adress från källan1');
    // Both the document and the source behind the finding have the same address.
    get('mark-reference').should('have.length', 2).first().click();
    get('reference-state').should('contain.text', 'Markerad som otillgänglig av Anna Ek');
    get('mark-reference').first().should('have.text', 'Ta bort markeringen');

    // The button moves the keyboard's place to the decision (NFR3).
    get('to-decision').click();
    cy.focused().should('have.text', 'Torgnys beslut');
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.attr', 'name', 'decision');
    get('decide-selected').check();
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.attr', 'data-testid', 'decision-note').type('Bra underlag');
    get('decide').click();
    get('decision-record').should('contain.text', 'Bra underlag');
    get('analysis-not-approved').should('not.exist');

    get('prepare-sv').click();
    get('received-text').should('contain.text', 'togs emot från Riksdagsmonitor');
    get('edit-headline').should('not.exist');
    get('publish-choose-time').should('not.exist');
    get('edit-section-politik').check();
    get('preview').click();
    get('analysis-statement').should('contain.text', 'Riksdagsmonitor');
    get('analysis-sources').should('contain.text', 'HD2');
    get('preview-back').click();
    get('publish-now').click();
    get('publish-message').should('have.text', 'Artikeln är publicerad.');

    get('to-analysis').click();
    get('analysis-is-published').should('be.visible');
    get('publishing-article').should('have.length', 1);
    get('prepare-sv').should('not.exist');
    get('to-analyses').click();
    get('analyses-decision').select('selected');
    get('analysis-row').should('have.length', 1);
  });

  /** Selects the first analysis and asks for a draft in Swedish. */
  const askForDraft = () => {
    open('/redaktion/analyser/b0000000-0000-4000-8000-000000000001');
    get('draft-not-possible').should('contain.text', 'måste först väljas ut');
    get('decide-selected').check();
    get('decide').click();
    get('draft-ask').should('have.text', 'Skriv ett utkast').click();
  };
  // The page asks how it goes every 5 seconds.
  const draftState = (text: string) =>
    cy.get('[data-testid="draft-state"]', { timeout: 12_000 }).should('contain.text', text);

  it('has a draft written, reaches it, and publishes it after the source has changed (US-0711 FR2 to FR6)', () => {
    askForDraft();
    draftState('Utkastet väntar');
    // The button stays on the page, so the keyboard keeps its place, but it asks for nothing more.
    cy.focused().should('have.attr', 'data-testid', 'draft-ask').click();
    draftState('Utkastet skrivs.');
    draftState('Utkastet är klart.');
    cy.then(() => {
      const asked = stub.calls.filter(({ name }) => name === 'write-draft');
      expect(asked.map(({ args }) => args)).to.deep.equal([
        {
          analysisId: 'b0000000-0000-4000-8000-000000000001',
          version: '0123456789abcdef',
          language: 'sv',
        },
      ]);
    });
    get('draft-cost').should('contain.text', '0,42 av 10,00');

    get('draft-article').click();
    // AI draft and Source analysis start closed, and stay open once opened (US-0613 FR3.3, FR3.4).
    get('section-ai-toggle').should('have.attr', 'aria-expanded', 'false').click();
    get('section-sources-toggle').click();
    get('claim').first().should('contain.text', 'Saknar stöd i analysen');
    get('claims-marked').should('contain.text', '1');
    get('edit-format-protected').should('contain.text', 'Analys');
    get('edit-origin-protected').should('contain.text', 'Redaktionellt');
    get('publish-choose-time').should('not.exist');
    get('link-fixed').should('be.visible');
    get('remove-link').should('not.exist');
    get('preview').click();
    get('opinion-statement').should('contain.text', 'Skriven med hjälp av AI');
    get('built-on-sources').should('contain.text', 'Riksdagsmonitor');
    get('preview-back').click();

    // The source changes the analysis while the editor is elsewhere.
    get('nav-articles').click();
    get('article-row-ai').should('have.length', 1);
    get('article-row-flag').should('not.exist');
    cy.then(() => stub.changeAnalysis());
    get('nav-analyses').click();
    get('nav-articles').click();
    get('article-row-flag').should('have.text', 'Analys ändrad eller återkallad');
    get('article-row-link').first().click();
    get('draft-versions').should('contain.text', '0123456789abcdef').and('contain.text', 'fedcba');
    get('edit-section-politik').check();
    get('draft-review').click();
    get('draft-flag').should('not.exist');
    cy.focused().should('have.text', 'Skriven från en analys');
    // What was changed on the page is still there.
    get('edit-section-politik').should('be.checked');
    get('publish-now').click();
    get('publish-message').should('have.text', 'Artikeln är publicerad.');
  });

  it('says in words why a draft failed, and lets the editor try again with the keyboard (US-0711 FR2.5)', () => {
    cy.then(() => stub.failNextDraft('ai_timeout'));
    askForDraft();
    draftState('Utkastet kunde inte skrivas. Det tog för lång tid.');
    get('draft-article').should('not.exist');
    get('draft-language').focus();
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.text', 'Försök igen');
    cy.press(Cypress.Keyboard.Keys.SPACE);
    draftState('Utkastet väntar');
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

      get('nav-analyses').click();
      get('analysis-row-link').first().click();
      get('mark-reference').first().click();
      get('decide-rejected').check();
      get('decide').click();
      get('field-error').should('be.visible');
      check();
      get('decide-selected').check();
      get('decide').click();
      get('prepare-sv').click();
      get('received-text').should('be.visible');
      check();
      get('preview').click();
      check();
      get('preview-back').click();

      get('nav-articles').click();
      get('article-row-link').last().click();
      get('section-sources-toggle').click();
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

    it(`shows a draft at ${width} px, accessible in both languages (US-0711 NFR5)`, () => {
      const check = () => {
        for (const language of ['en', 'sv']) {
          get(`language-switch-${language}`).click();
          cy.get('html').should('have.attr', 'lang', language);
          cy.assertNoHorizontalScroll();
          cy.checkSeriousA11y();
        }
      };
      cy.viewport(width, height);
      askForDraft();
      draftState('Utkastet är klart.');
      check();
      cy.then(() => stub.changeAnalysis());
      get('draft-article').click();
      get('section-ai-toggle').click();
      get('draft-flag').should('be.visible');
      check();
      get('preview').click();
      get('opinion-statement').should('be.visible');
      check();
      get('preview-back').click();
      get('nav-articles').click();
      get('article-row-ai').should('be.visible');
      check();
    });
  }
});
