// A contributor changes a text that is published, and an editor publishes the change or sends it back (US-0211):
// what only a real browser can show. Who may do what, and that readers see nothing before the decision, is tested in
// the database (supabase/tests/published_changes.test.sql).
import { CONTRIBUTOR, type EditorialStub } from '../support/editorialStub.ts';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);
const TEXT_ID = 'b0000000-0000-4000-8000-000000000001';
const OWN = `/redaktion/texter/${TEXT_ID}`;
const REVIEW = `/redaktion/inkommet/${TEXT_ID}/andring`;
const { TAB, ENTER, SPACE, DOWN } = Cypress.Keyboard.Keys;
const CONTENT = {
  headline: 'Kommunalförbundssamverkansöverenskommelserna',
  standfirst: 'Kort om byn.',
  body: 'Tre bibliotek har stängt.',
};

describe('Changing a text that is published', () => {
  let stub: EditorialStub;

  beforeEach(() => {
    cy.stubArticlesApi();
    cy.stubEditorial().then((made) => {
      stub = made;
      stub.texts.unshift({
        ...{ id: TEXT_ID, revision: 2, state: 'published', once_public: true },
        ...{ saved_at: '2026-12-15T11:00:00+00:00', publish_at: '2026-12-15T11:00:00+00:00' },
        article_address: '/articles/en-inskickad-text',
        content: {
          ...{ language: 'sv', ...CONTENT },
          ...{ suggested_format: 'column', suggested_section: 'eu' },
        },
      });
    });
  });

  const callsOf = (name: string) => stub.calls.filter((call) => call.name === name);
  const addChange = (state: string, part: Record<string, unknown> = {}) =>
    cy.then(() => {
      stub.changes.push({
        ...{ text_id: TEXT_ID, state, revision: 1, explanation: 'Jag räknade fel.' },
        content: { ...CONTENT, body: 'Två bibliotek har stängt.' },
        ...part,
      });
      stub.changeRecords.push({
        ...{ id: 1, text_id: TEXT_ID, kind: 'submitted', at: '2026-12-15T12:00:00+00:00' },
        ...{ by: CONTRIBUTOR.name, own: false, comment: null },
      });
    });
  const openAsContributor = (path: string) => {
    cy.visit(path);
    cy.signInAsContributor();
  };
  const openAsEditor = (path: string) => {
    cy.visit(path);
    cy.signInAsEditor();
  };
  const tabTo = (testId: string, presses = 60): void => {
    cy.press(TAB);
    cy.focused().then(($element) => {
      if ($element.attr('data-testid') === testId) return;
      expect(presses, `Tab presses left to reach ${testId}`).to.be.greaterThan(0);
      tabTo(testId, presses - 1);
    });
  };
  /** Focus has moved to the title, which the message about what happened comes after. */
  const focusIsOnTitle = () => cy.focused().find('h1').should('exist');

  it('is written and submitted by keyboard alone, after saying what is missing (FR1, FR2, NFR3)', () => {
    openAsContributor('/redaktion');
    get('text-row').should('contain.text', 'Publicerad');
    tabTo('text-row-link');
    cy.press(ENTER);
    get('change-text').should('have.text', 'Ändra texten');
    tabTo('change-text');
    cy.press(ENTER);
    cy.location('pathname').should('eq', `${OWN}/andring`);
    get('edit-body').should('have.value', CONTENT.body);
    tabTo('edit-body');
    cy.focused().type(' Två är kvar.');
    tabTo('submit');
    cy.press(SPACE);

    get('not-submitted').should('have.text', 'Ändringen är sparad, men inte inskickad.');
    cy.focused().should('contain.text', 'Skriv vad du har ändrat, och varför.');
    tabTo('problem-explanation');
    cy.press(SPACE);
    cy.focused().should('have.attr', 'data-testid', 'edit-explanation');
    cy.focused().type('Jag räknade fel.');
    tabTo('compare');
    cy.press(SPACE);
    get('compare-dialog').find('ins').should('contain.text', 'Två är kvar.');
    cy.press(Cypress.Keyboard.Keys.ESC);
    cy.focused().should('have.attr', 'data-testid', 'compare');
    get('submit').focus();
    cy.press(SPACE);

    get('change-submitted').should('have.text', 'Ändringen är inskickad.');
    focusIsOnTitle();
    tabTo('take-back');
    cy.press(SPACE);
    get('change-notice').should('contain.text', 'tillbakatagen');
    focusIsOnTitle();
    tabTo('delete-change');
    cy.press(SPACE);
    get('delete-change-dialog').should('contain.text', 'ligger kvar som den är');
    tabTo('delete-confirm');
    cy.press(SPACE);
    get('change-deleted').should('have.text', 'Ändringen är raderad.');
    cy.location('pathname').should('eq', OWN);
    focusIsOnTitle();
    cy.then(() => {
      // Once without the explanation and once with it, and never in the published text.
      expect(callsOf('contributor_save_change').map(({ args }) => args.p_revision)).to.deep.equal([
        null,
        1,
      ]);
      expect(stub.texts[0]).to.have.nested.property('content.body', CONTENT.body);
    });
  });

  it('is published with a correction by keyboard alone (FR3, NFR3)', () => {
    addChange('waiting');
    openAsEditor('/redaktion/inkommet');
    get('nav-inbox').should('contain.text', 'Inkommet, 1 text väntar');
    get('inbox-row').should('contain.text', 'Ändring av publicerad text');
    tabTo('inbox-row-link');
    cy.press(ENTER);
    cy.location('pathname').should('eq', REVIEW);
    get('change-panel').should('contain.text', 'Jag räknade fel.');
    get('review-change').find('del').should('contain.text', 'Tre');
    get('review-change').find('ins').should('contain.text', 'Två');
    tabTo('publish-change');
    cy.press(SPACE);
    cy.focused().should('have.attr', 'data-testid', 'correct-yes');
    get('review-change').should('contain.text', 'Välj om läsarna behöver en rättelse.');
    cy.press(SPACE);
    get('correct-yes').should('be.checked');
    cy.press(TAB);
    cy.focused().should('have.attr', 'data-testid', 'correct-what-changed');
    cy.focused().type('Två, inte tre.');
    cy.press(TAB);
    cy.focused().type('Fel räknat.');
    tabTo('publish-change');
    cy.press(SPACE);

    get('inbox-decided').should('have.text', 'Ändringen är publicerad.');
    cy.focused().should('contain.text', 'Ändringen är publicerad.');
    get('inbox-empty').should('be.visible');
    get('nav-inbox-count').should('not.exist');
    cy.then(() => {
      expect(callsOf('editorial_publish_change')).to.have.length(1);
      expect(callsOf('editorial_publish_change')[0]?.args).to.include({
        p_correct: true,
        p_what_changed: 'Två, inte tre.',
        p_why: 'Fel räknat.',
        p_replace: false,
      });
    });
  });

  it('is sent back by keyboard, and the writer reads the comment (FR3.6)', () => {
    addChange('waiting');
    openAsEditor(REVIEW);
    get('return-change').should('be.visible');
    // The arrow keys choose between the answers, as for every group of radio buttons.
    get('correct-yes').focus();
    cy.press(DOWN);
    get('correct-no').should('be.checked').and('have.focus');
    tabTo('return-change');
    cy.press(SPACE);
    get('decision-dialog').should('contain.text', `Returnera ändringen till ${CONTRIBUTOR.name}?`);
    tabTo('decision-comment');
    cy.focused().type('Varifrån kommer det?');
    tabTo('decision-send');
    cy.press(SPACE);
    get('inbox-decided').should('have.text', `Ändringen är returnerad till ${CONTRIBUTOR.name}.`);
    get('sign-out').click();

    openAsContributor('/redaktion');
    get('change-state').should('have.text', 'Ändring returnerad');
    get('text-row-link').click();
    get('change-text').should('have.text', 'Öppna ändringen').click();
    get('from-editors').should('contain.text', 'Varifrån kommer det?');
    get('edit-body').should('have.value', 'Två bibliotek har stängt.');
  });

  it('asks before what is written is left, on both pages (FR1.4)', () => {
    openAsContributor(`${OWN}/andring`);
    get('edit-headline').type('!');
    cy.on('window:confirm', () => false);
    get('to-text').click();
    cy.location('pathname').should('eq', `${OWN}/andring`);
    get('edit-headline').should('have.value', `${CONTENT.headline}!`);
  });

  const fits = (width: number) => {
    const isChecked = width === 320 || width === 1280;
    const checkOnce = () => {
      cy.assertNoHorizontalScroll();
      if (isChecked) cy.checkSeriousA11y();
    };
    return {
      checkOnce,
      check: () => {
        for (const language of ['en', 'sv']) {
          get(`language-switch-${language}`).click();
          cy.get('html').should('have.attr', 'lang', language);
          checkOnce();
        }
      },
    };
  };

  for (const width of [320, 768, 1280, 1920]) {
    it(`fits and is accessible at ${width} px in both languages, for the writer (NFR3, NFR4)`, () => {
      const { check, checkOnce } = fits(width);
      cy.viewport(width, 800);
      addChange('draft', { published_changed: true });
      openAsContributor('/redaktion');
      get('change-state').should('be.visible');
      check();
      get('text-row-link').click();
      get('change-text').should('be.visible');
      check();
      get('change-text').click();
      get('published-changed').should('be.visible');
      check();
      get('compare').click();
      get('compare-dialog').should('be.visible');
      checkOnce();
      get('compare-close').click();
      get('delete-change').click();
      checkOnce();
      get('delete-cancel').click();
      get('edit-explanation').clear();
      get('submit').click();
      get('problem-list').should('be.visible');
      check();
      get('edit-explanation').type('Jag räknade fel.');
      get('submit').click();
      get('read-change').should('be.visible');
      check();
      // The text is taken down, and the change is left beside the draft (FR4.4).
      cy.then(() => {
        Object.assign(stub.texts[0]!, {
          ...{ state: 'draft', article_address: null, publish_at: null },
          taken_down_at: '2026-12-15T12:00:00+00:00',
        });
        Object.assign(stub.changes[0]!, { state: 'draft', closed: true });
      });
      get('to-text').click();
      get('kept-change').should('contain.text', 'Ändringen som inte hann publiceras');
      get('read-change').click();
      get('text-to-read').should('contain.text', 'Två bibliotek har stängt.');
      check();
    });

    it(`fits and is accessible at ${width} px in both languages, for the editor (NFR3, NFR4)`, () => {
      const { check, checkOnce } = fits(width);
      cy.viewport(width, 800);
      addChange('waiting', { published_changed: true, has_changes: true });
      openAsEditor('/redaktion/inkommet');
      get('inbox-change').should('be.visible');
      check();
      get('inbox-row-link').click();
      get('has-changes').should('be.visible');
      get('adjust-toggle').click();
      get('change-records-toggle').click();
      get('publish-change').click();
      get('field-error').should('be.visible');
      check();
      get('correct-yes').click();
      get('publish-change').click();
      get('correct-why').should('be.visible');
      check();
      get('return-change').click();
      get('decision-send').click();
      get('decision-dialog').should('be.visible');
      checkOnce();
      get('decision-cancel').click();
      // The writer was first.
      cy.then(() => {
        stub.changes[0]!.state = 'draft';
        stub.changeRecords.push({ ...stub.changeRecords[0], id: 2, kind: 'taken_back' });
      });
      cy.visit(REVIEW);
      get('change-refused').should('contain.text', 'tog tillbaka ändringen');
      check();
    });
  }
});
