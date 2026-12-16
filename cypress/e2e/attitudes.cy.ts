// Torgny's attitude to the parties in the editor tool (US-0713): what only a real browser can show. Who
// may read and change them is tested in the database (supabase/tests/party_attitudes.test.sql).
//
// The attitudes here are INVENTED, see TEST_ATTITUDES. Torgny's own must never be written here.
import { TEST_ATTITUDES } from '../../supabase/functions/_shared/draftTestData.ts';
import type { EditorialStub } from '../support/editorialStub.ts';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);
const PAGE = '/redaktion/partier';

describe("Torgny's attitude to the parties in the editor tool", () => {
  let stub: EditorialStub;

  beforeEach(() => {
    cy.stubArticlesApi();
    cy.stubEditorial().then((made) => {
      stub = made;
    });
  });

  const open = (path = PAGE) => {
    cy.visit(path);
    cy.signInAsEditor();
  };
  const saves = () => stub.calls.filter(({ name }) => name === 'editorial_save_attitudes');
  const somebodyElseSaves = () =>
    stub.attitudes.versions.unshift({
      version: 2,
      attitudes: { ...TEST_ATTITUDES, C: 'very_positive' },
      saved_at: '2026-12-15T13:30:00+00:00',
      saved_by: 'Erik Lund',
    });

  /** Asks the browser: Cypress takes what is in a closed <details> for visible. */
  const isShown = (testId: string, shown: boolean) =>
    get(testId).should(($element) => {
      expect($element[0]?.checkVisibility(), `${testId} is shown`).to.equal(shown);
    });

  /** Presses Tab until the field or button has focus, as somebody without a mouse does. */
  const tabTo = (testId: string, presses = 40): void => {
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().then(($element) => {
      if ($element.attr('data-testid') === testId) return;
      expect(presses, `Tab presses left to reach ${testId}`).to.be.greaterThan(0);
      tabTo(testId, presses - 1);
    });
  };

  it('is reached from the menu, and changed and saved by keyboard alone (NFR3, FR1, FR2.6)', () => {
    open('/redaktion');
    get('article-row').should('have.length', 1);
    tabTo('nav-attitudes');
    cy.press(Cypress.Keyboard.Keys.ENTER);
    cy.location('pathname').should('eq', PAGE);
    get('attitudes-last').should(
      'have.text',
      'Version 1, sparad 15 december 2026 kl. 13:00 av Anna Ek',
    );

    get('attitude-C').should('have.value', 'neutral');
    tabTo('attitude-C');
    cy.press(Cypress.Keyboard.Keys.DOWN);
    get('attitude-C').should('have.value', 'leaning_positive');
    get('attitudes-state').should('have.text', 'Ej sparade ändringar');
    tabTo('attitudes-save');
    cy.press(Cypress.Keyboard.Keys.SPACE);
    get('attitudes-state').should('have.text', 'Sparad');
    get('attitudes-last').should('contain.text', 'Version 2');
    cy.focused().should('have.attr', 'data-testid', 'attitudes-save');
    cy.then(() => {
      expect(saves()).to.have.length(1);
      expect(saves()[0]?.args).to.deep.equal({
        p_version: 1,
        p_attitudes: { ...TEST_ATTITUDES, C: 'leaning_positive' },
      });
    });

    // The earlier version is there to open.
    tabTo('attitudes-version-1');
    isShown('attitudes-of-1', false);
    cy.press(Cypress.Keyboard.Keys.SPACE);
    isShown('attitudes-of-1', true);
    get('attitudes-of-1-C').should('contain.text', 'neutral');
  });

  it('asks before unsaved changes are left (FR2.9)', () => {
    const questions: string[] = [];
    let answer = false;
    cy.on('window:confirm', (text) => {
      questions.push(text);
      return answer;
    });
    open('/redaktion');
    get('nav-attitudes').click();
    get('attitude-C').select('very_positive');
    get('nav-articles').click();
    cy.wrap(questions).should('have.length', 1);
    cy.go('back');
    cy.wrap(questions).should('have.length', 2);
    cy.location('pathname').should('eq', PAGE);
    get('attitude-C').should('have.value', 'very_positive');

    // With the old choice back there is nothing to lose.
    get('attitude-C').select('neutral');
    get('nav-articles').click();
    get('article-row').should('have.length', 1);
    cy.wrap(questions).should('have.length', 2);
    get('nav-attitudes').click();
    get('attitude-C').select('very_positive');
    cy.then(() => {
      answer = true;
    });
    get('nav-articles').click();
    get('article-row').should('have.length', 1);
    cy.wrap(questions).should('have.length', 3);
  });

  it('is text for an editor who may not change it (FR1.3)', () => {
    cy.then(() => {
      stub.attitudes.mayChange = false;
    });
    open();
    get('attitudes-read-MP').should('contain.text', 'mycket negativ');
    get('attitudes-changers').should('contain.text', 'Det kan Erik Lund.');
    cy.get('main select').should('not.exist');
    get('attitudes-save').should('not.exist');
    cy.checkSeriousA11y();
  });

  it('writes over nothing that somebody else has saved (FR2.8)', () => {
    open();
    get('attitude-L').select('neutral');
    cy.then(somebodyElseSaves);
    get('attitudes-save').click();
    get('attitudes-conflict').should(
      'contain.text',
      'Erik Lund sparade en ny version 15 december 2026 kl. 14:30.',
    );
    get('attitude-L').should('have.value', 'neutral');
    cy.then(() => expect(stub.attitudes.versions).to.have.length(2));
    // Cypress answers yes to the question by itself.
    get('attitudes-load').click();
    get('attitudes-conflict').should('not.exist');
    get('attitude-C').should('have.value', 'very_positive');
    get('attitude-L').should('have.value', TEST_ATTITUDES.L);
    cy.focused().should('have.attr', 'data-testid', 'attitudes-now');
    get('attitudes-state').should('have.text', 'Sparad');
  });

  it('is asked for by nobody but an editor (FR5.1)', () => {
    cy.visit(PAGE);
    get('sign-in-form').should('be.visible');
    cy.then(() =>
      expect(stub.calls.filter(({ name }) => name.includes('attitudes'))).to.have.length(0),
    );
  });

  for (const [width, height] of [
    [320, 640],
    [834, 1112],
    [1280, 800],
    [1920, 1080],
  ] as const) {
    it(`fits and is accessible at ${width} px in both languages (NFR3)`, () => {
      const check = () => {
        for (const language of ['en', 'sv']) {
          get(`language-switch-${language}`).click();
          cy.get('html').should('have.attr', 'lang', language);
          cy.assertNoHorizontalScroll();
          cy.checkSeriousA11y();
        }
      };
      cy.viewport(width, height);
      // Before the first version: everything is missing.
      cy.then(() => {
        stub.attitudes.versions = [];
      });
      open();
      get('attitudes-none').should('be.visible');
      get('attitudes-save').click();
      get('problem-list').find('li').should('have.length', 8);
      check();
      get('problem-attitude-S').click();
      cy.focused().should('have.attr', 'data-testid', 'attitude-S');

      // With a version, an open earlier one, and a conflict.
      cy.then(() => {
        stub.attitudes.versions = [
          {
            version: 1,
            attitudes: TEST_ATTITUDES,
            saved_at: '2026-12-15T12:00:00+00:00',
            saved_by: 'Anna Ek',
          },
        ];
        somebodyElseSaves();
      });
      get('nav-articles').click();
      get('article-row').should('be.visible');
      get('nav-attitudes').click();
      get('attitudes-version-1').click();
      isShown('attitudes-of-1', true);
      get('attitude-L').select('neutral');
      cy.then(() => stub.attitudes.versions.unshift({ ...stub.attitudes.versions[0], version: 3 }));
      get('attitudes-save').click();
      get('attitudes-conflict').should('be.visible');
      check();

      // As text.
      cy.then(() => {
        stub.attitudes.mayChange = false;
      });
      get('attitudes-load').click();
      get('attitudes-read').should('be.visible');
      check();
    });
  }
});
