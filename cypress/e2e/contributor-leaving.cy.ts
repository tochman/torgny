// Removing somebody's access, giving it back, and deleting for good (US-0201, US6.1, US6.2): what only a real browser
// can show. What is deleted, when and by whom is tested in the database (supabase/tests/leaving.test.sql).
import { CONTRIBUTOR, type EditorialStub } from '../support/editorialStub.ts';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);
const TEXT_ID = 'b0000000-0000-4000-8000-000000000001';
const HEADLINE = 'Kommunalförbundssamverkansöverenskommelserna';
const ARTICLE = `/redaktion/artiklar/${TEXT_ID}`;

describe('When somebody leaves', () => {
  let stub: EditorialStub;

  const textIn = (state: string, part: object = {}) => ({
    ...{ id: TEXT_ID, revision: 1, state, saved_at: '2026-12-15T11:00:00+00:00' },
    content: {
      language: 'sv',
      headline: HEADLINE,
      standfirst: 'Kort om byn.',
      body: 'Ett **viktigt** ord.',
      suggested_format: 'column',
      suggested_section: 'eu',
    },
    ...part,
  });

  beforeEach(() => {
    cy.stubArticlesApi();
    cy.stubEditorial().then((made) => {
      stub = made;
      stub.access.push({
        ...{ contributor_id: CONTRIBUTOR.id, name: CONTRIBUTOR.name, email: CONTRIBUTOR.email },
        ...{ state: 'active', since: '2026-12-15T12:00:00+00:00', was_sent: true },
        profile_id: 'p-1',
      });
      stub.texts.push(textIn('waiting'));
    });
  });

  const callsOf = (name: string) => stub.calls.filter((call) => call.name === name);
  const openPeople = () => {
    cy.visit('/redaktion/skribenter');
    cy.signInAsEditor();
    get('access-row').should('contain.text', CONTRIBUTOR.name);
  };
  const remove = () => {
    get('access-remove').click();
    get('remove-consequences').should('contain.text', '1 text som väntar tas tillbaka.');
    get('remove-confirm').click();
    get('access-restore').should('be.visible');
  };
  /** A text that was public, and that the contributor sent in again: declined, or still being written. */
  const oncePublic = (state: 'declined' | 'draft') => {
    stub.texts.splice(0, 1, textIn(state, { once_public: true }));
    const about = { text_id: TEXT_ID, at: '2026-12-15T11:00:00+00:00', by: 'Anna Ek', own: true };
    const rest = { comment: null, publish_at: null };
    stub.records.push({ id: 1, kind: 'accepted', ...about, ...rest });
    if (state === 'declined') {
      stub.records.push({ id: 2, kind: 'declined', ...about, ...rest, comment: 'Inte igen.' });
    }
  };

  it('says what happens before access is removed, and gives it back (US6.1)', () => {
    openPeople();
    get('access-remove').click();
    cy.focused().should('contain.text', `Ta bort tillgången för ${CONTRIBUTOR.name}?`);
    get('remove-consequences')
      .should('contain.text', '1 text som väntar tas tillbaka.')
      .and('contain.text', '1 opublicerad text raderas 14 januari 2027');
    // Nothing is done until it is confirmed.
    cy.press(Cypress.Keyboard.Keys.ESC);
    get('remove-access-dialog').should('not.exist');
    cy.then(() => expect(callsOf('editorial_remove_access')).to.have.length(0));

    remove();
    get('access-result')
      .should('contain.text', 'har inte tillgång längre')
      .parent()
      .should('have.focus');
    get('access-state')
      .should('contain.text', 'Borttagen')
      .and('contain.text', 'kan ges tillbaka till 14 januari 2027');
    get('access-restore').click();
    get('access-result').should('contain.text', 'har tillgång igen').parent().should('have.focus');
    get('access-remove').should('be.visible');

    // The text that waited is a draft again, and says why.
    get('sign-out').click();
    cy.visit('/redaktion');
    cy.signInAsContributor();
    get('text-row').should('contain.text', 'Togs tillbaka');
  });

  it('offers to give access back when the address is invited again (BR2.4)', () => {
    openPeople();
    remove();
    get('access-invite').click();
    get('invite-name').type('Nils');
    get('invite-email').type(CONTRIBUTOR.email);
    get('invite-send').click();
    get('invite-removed').should('contain.text', 'finns kvar till 14 januari 2027');
    get('invite-restore').click();
    get('invite-dialog').should('not.exist');
    get('access-result').should('contain.text', 'har tillgång igen');
    get('access-row').should('have.length', 1);
  });

  it('stops somebody who is writing, at the next save (BR1.5)', () => {
    cy.visit('/redaktion/texter/ny');
    cy.signInAsContributor();
    get('edit-headline').type('Mitt i en mening');
    cy.then(() => {
      Object.assign(stub.access[0] ?? {}, { state: 'removed' });
    });
    get('save').click();
    get('no-access').should('be.visible');
    get('edit-headline').should('not.exist');
    cy.then(() => expect(stub.texts).to.have.length(1));
  });

  it('shows a declined text, which only an administrator can delete for good (BR4.1, BR4.3)', () => {
    oncePublic('declined');
    cy.visit(ARTICLE);
    cy.signInAsEditor();
    get('declined-text')
      .should('contain.text', HEADLINE)
      .and('contain.text', 'Den kan läsas men inte ändras');
    get('edit-headline').should('not.exist');
    get('article-delete').should('not.exist');

    cy.then(() => {
      stub.administrator = true;
    });
    cy.reload();
    get('article-delete').click();
    get('confirm-dialog')
      .should('contain.text', `”${HEADLINE}” raderas för alltid`)
      .and('contain.text', `försvinner också för ${CONTRIBUTOR.name}`);
    get('confirm-ok').click();
    get('list-deleted').should('be.visible');
    cy.then(() => {
      expect(callsOf('editorial_delete').map(({ args }) => args)).to.deep.equal([
        { p_id: TEXT_ID, p_revision: 1, p_reason: null, p_contributor_state: 'declined' },
      ]);
    });
  });

  for (const width of [320, 1280]) {
    it(`fits and is accessible at ${width} px in both languages (NFR5, NFR6)`, () => {
      const checkOnce = () => {
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
      };
      // A dialog covers the choice of language, so it is opened again in each.
      const inBoth = (check: () => void) => {
        for (const language of ['en', 'sv']) {
          get(`language-switch-${language}`).click();
          cy.get('html').should('have.attr', 'lang', language);
          check();
        }
      };
      cy.viewport(width, 800);
      openPeople();
      inBoth(() => {
        get('access-remove').click();
        get('remove-consequences').find('li').should('have.length', 2);
        checkOnce();
        get('remove-cancel').click();
      });
      remove();
      inBoth(checkOnce);
      inBoth(() => {
        get('access-invite').click();
        get('invite-name').type('N');
        get('invite-email').type(CONTRIBUTOR.email);
        get('invite-send').click();
        get('invite-removed').should('be.visible');
        checkOnce();
        get('invite-cancel').click();
      });

      cy.then(() => {
        stub.administrator = true;
        oncePublic('declined');
      });
      cy.visit(ARTICLE);
      get('declined-text').should('be.visible');
      inBoth(() => {
        checkOnce();
        get('article-delete').click();
        get('confirm-dialog').should('be.visible');
        checkOnce();
        get('confirm-cancel').click();
      });

      get('sign-out').click();
      cy.visit('/redaktion');
      cy.signInAsContributor();
      get('no-access').should('be.visible');
      inBoth(checkOnce);
    });
  }
});
