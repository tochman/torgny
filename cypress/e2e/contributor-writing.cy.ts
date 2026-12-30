// An invited person chooses a password, writes a text and submits it, and an editor reads it (US-0201):
// what only a real browser can show. Who may do what is tested in the database (supabase/tests/), and the
// calls against a real one in contributorWriting.integration.test.ts.
import {
  CONTRIBUTOR,
  CONTRIBUTOR_SESSION,
  type EditorialStub,
  LINK_CODE,
} from '../support/editorialStub.ts';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);
const LINK = `/redaktion/losenord#kod=${LINK_CODE}`;
/** Where the tool keeps the session, and the name of the channel between its tabs. */
const SESSION_KEY = 'torgny.editorial';
const TEXT_ID = 'b0000000-0000-4000-8000-000000000001';

describe('Writing for Torgny', () => {
  let stub: EditorialStub;

  beforeEach(() => {
    cy.stubArticlesApi();
    cy.stubEditorial().then((made) => {
      stub = made;
    });
  });

  const callsOf = (name: string) => stub.calls.filter((call) => call.name === name);
  const addText = (state: string, headline = 'Därför behövs byn', language = 'sv') =>
    cy.then(() => {
      stub.texts.unshift({
        id: TEXT_ID,
        revision: 1,
        state,
        saved_at: '2026-12-15T11:00:00+00:00',
        content: {
          language,
          headline,
          standfirst: 'Kort om byn.',
          body: 'Ett **viktigt** ord.\n\n- En punkt',
          suggested_format: 'column',
          suggested_section: 'eu',
        },
      });
    });
  const openAsContributor = (path = '/redaktion') => {
    cy.visit(path);
    cy.signInAsContributor();
  };

  it('lets an invited person choose a password, and leaves no trace of the code (US1.2, NFR1.10)', () => {
    cy.visit(LINK);
    get('password-form').should('be.visible');
    cy.location('href').should('not.contain', LINK_CODE);
    get('password-field').type('kort{enter}');
    get('password-form').should('contain.text', 'för kort');
    get('password-field').should('have.focus').clear();
    get('password-field').type(`${CONTRIBUTOR.password}{enter}`);

    cy.contains('h1', 'Mina texter').should('be.visible');
    cy.location('pathname').should('eq', '/redaktion');
    get('signed-in-as').should('have.text', `Inloggad som ${CONTRIBUTOR.name}`);
    cy.window().then((win) => {
      const kept = JSON.stringify([
        { ...win.localStorage },
        { ...win.sessionStorage },
        win.history.state,
        win.document.cookie,
      ]);
      expect(kept).not.to.contain(LINK_CODE);
      expect(kept).not.to.contain(CONTRIBUTOR.password);
    });
    // The code is in no address that the browser has asked for either.
    cy.window().then((win) => {
      const asked = win.performance.getEntriesByType('resource').map(({ name }) => name);
      expect(asked.join(' ')).not.to.contain(LINK_CODE);
    });
  });

  it('says so when a link has been used, and opens another link in the same tab (US1.2)', () => {
    cy.visit('/redaktion/losenord#kod=fel');
    get('password-invalid').should('be.visible');
    cy.window().then((win) => {
      win.location.hash = `kod=${LINK_CODE}`;
    });
    get('password-form').should('be.visible');
    cy.location('hash').should('eq', '');
  });

  it('writes and submits a text by keyboard alone, after saying what is missing (US2.1, US3.1)', () => {
    const tabTo = (testId: string, presses = 40): void => {
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.focused().then(($element) => {
        if ($element.attr('data-testid') === testId) return;
        expect(presses, `Tab presses left to reach ${testId}`).to.be.greaterThan(0);
        tabTo(testId, presses - 1);
      });
    };
    openAsContributor();
    get('first-text').should('be.visible');
    tabTo('first-text');
    cy.press(Cypress.Keyboard.Keys.ENTER);
    get('edit-headline').should('be.visible');
    tabTo('edit-headline');
    cy.focused().type('Därför behövs byn');
    tabTo('submit');
    cy.press(Cypress.Keyboard.Keys.SPACE);

    get('not-submitted').should('be.visible');
    cy.location('pathname').should('match', /\/redaktion\/texter\/[0-9a-f-]{36}$/);
    get('edit-headline').should('have.value', 'Därför behövs byn');
    get('problem-list').find('li').should('have.length', 3);
    get('problem-language').focus();
    cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.focused().should('have.attr', 'data-testid', 'edit-language');
    get('edit-language').select('sv');
    tabTo('edit-standfirst');
    cy.focused().type('Kort om byn.');
    tabTo('edit-body');
    cy.focused().type('Ett viktigt ord.');
    get('save-state').should('have.text', 'Ej sparade ändringar');
    tabTo('submit');
    cy.press(Cypress.Keyboard.Keys.SPACE);

    get('text-submitted').should('have.text', 'Texten är inskickad.');
    get('text-to-read').should('contain.text', 'Ett viktigt ord.');
    cy.then(() => {
      const saves = callsOf('contributor_save').map(({ args }) => args);
      expect(saves).to.have.length(2);
      expect(new Set(saves.map(({ p_id }) => p_id)).size).to.equal(1);
      expect(saves.every((args) => args.p_contributor === CONTRIBUTOR.id)).to.equal(true);
    });
    get('to-texts').click();
    get('text-row').should('have.length', 1).and('contain.text', 'Väntar');
  });

  it('keeps what is written when the text was changed somewhere else (AC2.1.5)', () => {
    addText('draft');
    openAsContributor(`/redaktion/texter/${TEXT_ID}`);
    get('edit-headline').type(' nu');
    cy.then(() => {
      Object.assign(stub.texts[0]!, { revision: 5 });
    });
    get('save').click();
    get('conflict').should('contain.text', 'Texten har ändrats någon annanstans');
    get('edit-headline').should('have.value', 'Därför behövs byn nu');
    // Cypress says yes to the question.
    get('conflict-keep').click();
    get('save-state').should('contain.text', 'Sparad');
    get('conflict').should('not.exist');
    cy.then(() => {
      expect(stub.texts[0]).to.have.nested.property('content.headline', 'Därför behövs byn nu');
      expect(stub.texts[0]).to.have.property('revision', 6);
    });
  });

  it('shows at once that a text was not saved, however far down the button is (BR4.8)', () => {
    openAsContributor('/redaktion/texter/ny');
    get('edit-headline').type('Därför behövs byn');
    cy.then(() => {
      cy.intercept('POST', '**/rpc/contributor_*', { statusCode: 500, body: {} });
    });
    cy.viewport(320, 640);
    get('save').scrollIntoView().click();
    get('save-failed').should(($message) => {
      const { top, bottom } = $message[0]!.getBoundingClientRect();
      expect(top).to.be.at.least(-1);
      expect(bottom).to.be.at.most(640);
    });
    get('edit-headline').should('have.value', 'Därför behövs byn');
  });

  it('shows editors what waits, to read and not to change (US4.1)', () => {
    addText('waiting');
    cy.visit('/redaktion');
    cy.signInAsEditor();
    get('nav-inbox').should('contain.text', 'Inkommet, 1 text väntar').click();
    get('inbox-row').should('have.length', 1).and('contain.text', CONTRIBUTOR.name);
    get('inbox-row-link').click();
    get('text-to-read').should('contain.text', 'Ett viktigt ord.').and('have.attr', 'lang', 'sv');
    get('text-to-read').find('strong').should('have.text', 'viktigt');
    cy.get('main').find('input, textarea, select, button').should('not.exist');
    cy.then(() => {
      expect(stub.calls.filter(({ name }) => name.startsWith('contributor_'))).to.have.length(0);
    });
  });

  it('invites somebody, who is then in the list (US1.1)', () => {
    cy.visit('/redaktion/skribenter');
    cy.signInAsEditor();
    get('access-invite').click();
    cy.focused().should('have.attr', 'data-testid', 'invite-name');
    get('invite-name').type('Ada Prov');
    get('invite-email').type('ada@example.org{enter}');
    get('invite-dialog').should('not.exist');
    cy.focused().should('have.attr', 'data-testid', 'access-invite');
    get('access-result').should('have.text', 'Inbjudan är skickad till Ada Prov.');
    get('access-row').should('have.length', 1).and('contain.text', 'Inbjuden');
    get('access-resend').click();
    cy.then(() => {
      expect(callsOf('access resend')).to.have.length(1);
    });
  });

  it('empties the page when another person signs in in another tab (FD R-02, NFR1.13)', () => {
    cy.visit('/redaktion/artiklar/a0000000-0000-4000-8000-000000000001');
    cy.signInAsEditor();
    get('edit-headline').type(' hemligt');
    // As the other tab does it: it keeps the new session on the device, and tells the other tabs.
    cy.window().then((win) => {
      const session = { ...CONTRIBUTOR_SESSION, expires_at: 4102444800 };
      win.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      const channel = new win.BroadcastChannel(SESSION_KEY);
      channel.postMessage({ event: 'SIGNED_IN', session });
      channel.close();
    });
    get('signed-in-as').should('have.text', `Inloggad som ${CONTRIBUTOR.name}`);
    get('edit-headline').should('not.exist');
    get('nav-articles').should('not.exist');
    cy.then(() => {
      expect(callsOf('editorial_save')).to.have.length(0);
    });
  });

  it('loads only the pages for the person who has signed in (NFR8.3)', () => {
    const loaded = (win: Cypress.AUTWindow) =>
      win.performance
        .getEntriesByType('resource')
        .map(({ name }) => name)
        .join(' ');
    openAsContributor();
    cy.contains('h1', 'Mina texter').should('be.visible');
    cy.window().then((win) => {
      expect(loaded(win)).to.contain('ContributorPages');
      expect(loaded(win)).not.to.contain('EditorPages');
    });
  });

  for (const width of [320, 1280]) {
    it(`fits and is accessible at ${width} px in both languages (NFR3, NFR4)`, () => {
      const check = () => {
        for (const language of ['en', 'sv']) {
          get(`language-switch-${language}`).click();
          cy.get('html').should('have.attr', 'lang', language);
          cy.assertNoHorizontalScroll();
          cy.checkSeriousA11y();
        }
      };
      cy.viewport(width, 800);
      // The headline is one long word, as they can be in Swedish.
      addText('waiting', 'Kommunalförbundssamverkansöverenskommelserna');
      cy.visit('/redaktion/losenord#kod=fel');
      get('password-invalid').should('be.visible');
      check();
      cy.visit('/');
      cy.visit(LINK);
      get('password-form').should('be.visible');
      get('password-submit').click();
      check();
      get('password-field').type(`${CONTRIBUTOR.password}{enter}`);

      get('text-row').should('be.visible');
      check();
      get('text-row-link').click();
      get('read-text').should('be.visible');
      check();
      get('new-text').click();
      get('edit-headline').should('be.visible');
      get('submit').click();
      get('not-submitted').should('be.visible');
      check();
      get('sign-out').click();

      cy.signInAsEditor();
      get('nav-inbox-count').should('have.text', '1');
      get('nav-inbox').click();
      get('inbox-row').should('be.visible');
      check();
      get('inbox-row-link').click();
      get('submission-about').should('be.visible');
      check();
      cy.then(() => {
        stub.access.push({
          contributor_id: CONTRIBUTOR.id,
          name: CONTRIBUTOR.name,
          email: `${'en-lång-adress-'.repeat(4)}@example.org`,
          state: 'invited',
          since: '2026-12-15T11:00:00+00:00',
          was_sent: false,
        });
      });
      get('nav-contributors').click();
      get('access-row').should('be.visible');
      check();
      get('access-invite').click();
      get('invite-send').click();
      cy.assertNoHorizontalScroll();
      cy.checkSeriousA11y();
    });
  }
});
