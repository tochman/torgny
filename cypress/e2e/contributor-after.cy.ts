// What happens to a contributor's text after the decision (US-0201, US4.5, US5.3, US5.4): what only a real browser
// can show. The rules, the limits on e-mails and who may do what are tested in the database (supabase/tests/).
import { CONTRIBUTOR, type EditorialStub } from '../support/editorialStub.ts';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);
const TEXT_ID = 'b0000000-0000-4000-8000-000000000001';
const HEADLINE = 'Kommunalförbundssamverkansöverenskommelserna';
const ARTICLE = `/redaktion/artiklar/${TEXT_ID}`;
const OWN = `/redaktion/texter/${TEXT_ID}`;

describe("A contributor's text after the decision", () => {
  let stub: EditorialStub;

  beforeEach(() => {
    cy.stubArticlesApi();
    cy.stubEditorial().then((made) => {
      stub = made;
      stub.access.push({
        ...{ contributor_id: CONTRIBUTOR.id, name: CONTRIBUTOR.name, email: CONTRIBUTOR.email },
        ...{ state: 'active', since: '2026-12-15T12:00:00+00:00', was_sent: true },
        profile_id: 'p-1',
      });
      stub.texts.unshift({
        id: TEXT_ID,
        revision: 1,
        state: 'waiting',
        saved_at: '2026-12-15T11:00:00+00:00',
        content: {
          language: 'sv',
          headline: HEADLINE,
          standfirst: 'Kort om byn.',
          body: 'Ett **viktigt** ord.',
          suggested_format: 'column',
          suggested_section: 'eu',
        },
      });
    });
  });

  const callsOf = (name: string) => stub.calls.filter((call) => call.name === name);
  const openInbox = () => {
    cy.visit(`/redaktion/inkommet/${TEXT_ID}`);
    cy.signInAsEditor();
  };
  const publish = () => {
    openInbox();
    get('publish-now').click();
    get('publish-badge').should('have.text', 'Publicerad');
  };
  const schedule = () => {
    openInbox();
    get('publish-choose-time').click();
    cy.get('input[type="date"]').type('2030-01-02');
    cy.get('input[type="time"]').type('08:00');
    get('publish-schedule').click();
    get('publish-badge').should('have.text', 'Schemalagd');
  };
  const takeDown = () => {
    get('publish-unpublish').click();
    get('confirm-ok').click();
    get('held-note').should('be.visible');
  };
  /** Signs in on the page where the editor signed out, which a contributor does not have. */
  const goOnAsContributor = () => {
    get('sign-out').click();
    cy.signInAsContributor();
    cy.contains('main a', 'Till mina texter').click();
  };
  const goOnAsEditor = (path: string) => {
    get('sign-out').click();
    cy.visit(path);
    cy.signInAsEditor();
  };

  it('takes a text down, which the contributor changes and submits again (US5.4)', () => {
    publish();
    // Not published, so it goes when the text is taken down.
    get('edit-standfirst').clear().type('Bara utkast.');
    get('save').click();
    get('save-state').should('contain.text', 'Sparad');
    get('publish-unpublish').click();
    get('confirm-dialog')
      .should('contain.text', `${CONTRIBUTOR.name} får ett mejl`)
      .and('contain.text', 'Ändringar som inte är publicerade tas bort.');
    get('confirm-ok').click();
    cy.focused().should('have.attr', 'data-testid', 'held-note');
    get('edit-standfirst').should('have.value', 'Kort om byn.');
    get('publish-now').should('contain.text', 'Publicera igen');

    goOnAsContributor();
    get('taken-down')
      .should('contain.text', HEADLINE)
      .and('contain.text', 'är inte längre publicerad');
    get('text-row').should('contain.text', 'Avpublicerad');
    get('taken-down-link').click();
    get('was-taken-down').should('contain.text', 'Texten avpublicerades');
    get('edit-standfirst').clear().type('Ny ingress.');
    get('save').click();
    get('save-state').should('contain.text', 'Sparad');
    // It has been opened, so the message is gone.
    cy.contains('a', 'Mina texter').click();
    get('text-row').should('be.visible');
    get('taken-down').should('not.exist');

    // Editors know that it exists, but not what is in it.
    goOnAsEditor('/redaktion');
    cy.contains('[data-testid="article-row"]', HEADLINE)
      .should('contain.text', 'Skribenten arbetar med texten')
      .find('[data-testid="article-row-link"]')
      .click();
    get('held-text')
      .should('contain.text', `${CONTRIBUTOR.name} arbetar med texten.`)
      .and('contain.text', 'avpublicerade texten')
      .and('not.contain.text', 'Ny ingress.');
    get('edit-headline').should('not.exist');

    get('sign-out').click();
    cy.visit(OWN);
    cy.signInAsContributor();
    get('submit').click();
    get('text-submitted').should('be.visible');
    goOnAsEditor('/redaktion/inkommet');
    get('inbox-row').should('contain.text', 'Inskickad igen');
  });

  it('removes a time, and publishes the text again before the contributor has changed it', () => {
    schedule();
    get('publish-unschedule').click();
    get('confirm-dialog').should(
      'contain.text',
      'Texten publiceras inte 2 januari 2030 kl. 08:00.',
    );
    get('confirm-ok').click();
    get('held-note').should('contain.text', 'Tiden är borttagen');
    get('publish-message').should('have.text', 'Tiden är borttagen.');
    get('publish-now').click();
    get('publish-badge').should('have.text', 'Publicerad');
    get('held-note').should('not.exist');
  });

  it('says that the contributor was first, and keeps what the editor wrote (BR4.3)', () => {
    publish();
    takeDown();
    get('edit-headline').type('!');
    // The contributor saves in the meantime.
    cy.window().then((win) =>
      win.fetch('http://localhost:54321/rest/v1/rpc/contributor_save', {
        method: 'POST',
        body: JSON.stringify({
          p_id: TEXT_ID,
          p_revision: stub.texts[0]?.revision,
          p_content: stub.texts[0]?.content,
        }),
      }),
    );
    get('save').click();
    get('somebody-first')
      .should('contain.text', 'Ditt beslut gäller inte')
      .and('contain.text', `${CONTRIBUTOR.name} har sparat en ändring`);
    get('edit-headline').should('have.value', `${HEADLINE}!`);
  });

  it('archives a public text, and deletes it for the contributor too', () => {
    publish();
    get('publish-archive').click();
    get('confirm-dialog').should('contain.text', `${CONTRIBUTOR.name} får ett mejl`);
    get('confirm-ok').click();
    get('archived-banner').should('be.visible');
    get('article-delete').click();
    get('confirm-dialog').should('contain.text', `försvinner också för ${CONTRIBUTOR.name}`);
    get('confirm-ok').click();
    get('list-deleted').should('be.visible');
    cy.then(() => expect(callsOf('editorial_delete')).to.have.length(1));
    // The list of articles has the address of Mina texter.
    get('sign-out').click();
    cy.signInAsContributor();
    get('texts-empty').should('be.visible');
  });

  for (const width of [320, 1280]) {
    it(`fits and is accessible at ${width} px in both languages (NFR5, NFR6)`, () => {
      const checkOnce = () => {
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
      };
      const check = () => {
        for (const language of ['en', 'sv']) {
          get(`language-switch-${language}`).click();
          cy.get('html').should('have.attr', 'lang', language);
          checkOnce();
        }
      };
      cy.viewport(width, 800);
      cy.visit('/redaktion/inkommet');
      cy.signInAsEditor();
      get('inbox-mail-limit').should('contain.text', 'högst tre per dygn');
      check();
      get('inbox-row-link').click();
      get('publish-now').click();
      get('publish-unpublish').click();
      get('confirm-dialog').should('be.visible');
      checkOnce();
      get('confirm-ok').click();
      get('held-note').should('be.visible');
      check();
      get('publish-archive').click();
      checkOnce();
      get('confirm-cancel').click();

      goOnAsContributor();
      get('taken-down').should('be.visible');
      check();
      get('taken-down-link').click();
      get('was-taken-down').should('be.visible');
      get('mail-limit').should('contain.text', 'högst tre per dygn');
      check();
      get('edit-headline').type('!');
      get('save').click();
      get('save-state').should('contain.text', 'Sparad');

      goOnAsEditor('/redaktion');
      get('article-row-held').should('contain.text', 'Skribenten arbetar med texten');
      check();
      cy.visit(ARTICLE);
      get('held-text').should('be.visible');
      check();
    });
  }
});
