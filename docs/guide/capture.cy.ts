// Photographs the tool for the guidebook and the films (US-0214), with the tests' made-up people only (NFR1).
// Run by capture.sh. Each picture has the name that guide.html and films.py use.
import { CONTRIBUTOR, type EditorialStub, LINK_CODE } from '../../cypress/support/editorialStub.ts';
import { CONTRIBUTOR_TERMS_VERSION } from '../../src/domain/contributorTerms.ts';

const get = (id: string) => cy.get(`[data-testid="${id}"]`);
const ID = 'b0000000-0000-4000-8000-000000000001';
const AT = '2026-12-15T12:00:00+00:00';
const CONTENT = {
  language: 'sv',
  headline: 'Biblioteket är mer än böcker',
  standfirst:
    'I vår by är biblioteket den sista platsen där alla möts. Den är värd att betala för.',
  body: 'En tisdag i november är det fullt vid borden. Någon läser tidningen, någon får hjälp med en blankett.\n\n## En plats för alla\n\nFå andra rum är öppna för var och en, utan att man måste köpa något. Det är en **liten** kostnad för kommunen och en stor sak för byn.',
  suggested_format: 'column',
  suggested_section: 'debatt',
};
const COMMENT = 'Fin text! Berätta också vad du vill att kommunen gör, så blir slutet starkare.';
/** So narrow that whole lines can be read in a film on a phone. */
const NARROW = 560;

const shot = (name: string, capture: 'viewport' | 'fullPage' = 'viewport') => {
  cy.document().then((doc) =>
    Promise.all([doc.fonts.ready, ...doc.getAnimations().map((a) => a.finished)]),
  );
  cy.screenshot(name, { capture, overwrite: true });
};
/** The same page again, narrow, for the films. */
const narrow = (name: string) => {
  cy.viewport(NARROW, 720);
  shot(`${name}-smal`, 'fullPage');
  cy.viewport(1280, 720);
};
/** Without the frame around the button that was just used, which would be taken for a marking. */
const withoutFocus = () =>
  cy.document().then((doc) => (doc.activeElement as HTMLElement | null)?.blur());

describe('the pictures', () => {
  let stub: EditorialStub;
  beforeEach(() => {
    cy.stubArticlesApi();
    cy.stubEditorial().then((made) => {
      stub = made;
    });
  });
  const add = (part: Record<string, unknown>, content = {}) =>
    cy.then(() => {
      stub.texts.unshift({
        id: ID,
        revision: 1,
        state: 'draft',
        saved_at: AT,
        content: { ...CONTENT, ...content },
        ...part,
      });
    });
  const openList = () => {
    cy.visit('/redaktion');
    cy.signInAsContributor();
    get('text-row').should('be.visible');
    withoutFocus();
  };

  it('joining', () => {
    cy.visit('/skribenter');
    cy.contains('h1', 'Saknar du').should('be.visible');
    shot('01-skribenter', 'fullPage');
    cy.then(() => {
      stub.terms = { version: CONTRIBUTOR_TERMS_VERSION, first: true };
    });
    cy.visit(`/redaktion/losenord#kod=${LINK_CODE}`);
    get('password-field').type(CONTRIBUTOR.password);
    withoutFocus();
    shot('02-losenord');
    get('password-field').type('{enter}');
    cy.contains('h1', 'Innan du skriver').should('be.visible');
    withoutFocus();
    shot('03-villkor');
    narrow('03-villkor');
    get('terms-accept').scrollIntoView();
    shot('04-villkor-godkann');
    get('terms-accept').click();
    get('first-text').should('be.visible');
    withoutFocus();
    shot('05-mina-texter-tom');
  });

  it('signing in', () => {
    cy.visit('/redaktion');
    get('forgotten-password').should('be.visible');
    withoutFocus();
    shot('19-logga-in');
    get('forgotten-password').click();
    get('password-email').type(CONTRIBUTOR.email);
    withoutFocus();
    shot('20-glomt-losenord');
    cy.visit('/redaktion/losenord#kod=fel');
    get('password-ask-again').should('be.visible');
    withoutFocus();
    shot('21-gammal-lank');
  });

  it('writing', () => {
    cy.visit('/redaktion/texter/ny');
    cy.signInAsContributor();
    get('edit-headline').should('be.visible');
    withoutFocus();
    shot('06-ny-text');
    get('edit-language').select('sv');
    get('edit-suggested-format').select('column');
    get('edit-suggested-section').select('debatt');
    get('edit-headline').type(CONTENT.headline, { delay: 0 });
    get('edit-standfirst').type(CONTENT.standfirst, { delay: 0 });
    withoutFocus();
    shot('07-rubrik-ingress');
    get('edit-body').invoke('val', '').type(CONTENT.body, { delay: 0 });
    withoutFocus();
    get('format-bold').scrollIntoView({ offset: { top: -140, left: 0 } });
    shot('08-text');
    narrow('08-text');
    get('format-link').click();
    get('link-label').clear().type('kommunens budget', { delay: 0 });
    get('link-address').type('https://example.org/budget', { delay: 0 });
    withoutFocus();
    shot('22-lank');
    get('link-cancel').click();
    get('save').click();
    get('save-state').should('contain.text', 'Sparad');
    get('format-image').click();
    get('image-alt').type('Bord och bokhyllor i byns bibliotek', { delay: 0 });
    get('image-credit').type('Foto: Anna Ek', { delay: 0 });
    withoutFocus();
    shot('09-bild');
    get('image-cancel').click();
    get('lead-image').scrollIntoView({ offset: { top: -200, left: 0 } });
    withoutFocus();
    shot('23-huvudbild');
    get('preview').click();
    cy.contains('Så här ser texten ut').should('be.visible');
    withoutFocus();
    shot('10-forhandsgranska');
    cy.contains('button', 'Tillbaka till texten').click();
    cy.scrollTo('top');
    withoutFocus();
    shot('11-klar');
    get('delete-text').click();
    cy.get('dialog[open]').should('be.visible');
    withoutFocus();
    shot('24-radera');
    cy.get('dialog[open]').contains('button', 'Avbryt').click();
    get('submit').click();
    get('text-submitted').should('be.visible');
    cy.scrollTo('top');
    withoutFocus();
    shot('12-inskickad');
    narrow('12-inskickad');
    get('to-texts').click();
    get('text-row').should('be.visible');
    withoutFocus();
    shot('13-lista-vantar');
    narrow('13-lista-vantar');
  });

  it('missing', () => {
    add({}, { standfirst: '', language: null });
    cy.visit(`/redaktion/texter/${ID}`);
    cy.signInAsContributor();
    get('submit').click();
    get('not-submitted').should('be.visible');
    withoutFocus();
    shot('14-saknas');
    narrow('14-saknas');
  });

  it('changed somewhere else', () => {
    add({});
    cy.visit(`/redaktion/texter/${ID}`);
    cy.signInAsContributor();
    get('edit-headline').type('!');
    cy.then(() => {
      if (stub.texts[0]) stub.texts[0].revision = 2;
    });
    get('save').click();
    cy.contains('Texten har ändrats någon annanstans').should('be.visible');
    cy.scrollTo('top');
    withoutFocus();
    shot('26-andrad-nagon-annanstans');
  });

  it('returned', () => {
    add({ state: 'waiting' });
    cy.visit(`/redaktion/inkommet/${ID}`);
    cy.signInAsEditor();
    get('submission-return').click();
    get('decision-comment').type(COMMENT, { delay: 0 });
    get('decision-send').click();
    get('inbox-decided').should('be.visible');
    get('sign-out').click();
    cy.signInAsContributor();
    cy.contains('main a', 'Till mina texter').click();
    get('text-row-link').click();
    get('from-editors').should('be.visible');
    withoutFocus();
    shot('17-returnerad');
    narrow('17-returnerad');
  });

  it('every state', () => {
    const record = { at: AT, comment: COMMENT, publish_at: null };
    const texts: [string, string, Record<string, unknown>][] = [
      ['Lärarna behöver tid', 'draft', {}],
      ['Biblioteket är mer än böcker', 'waiting', {}],
      ['Låt byn växa', 'returned', { record: { ...record, kind: 'returned' } }],
      [
        'Tåget ska gå i tid',
        'declined',
        { record: { ...record, kind: 'declined' }, delete_on: '2027-12-15' },
      ],
      ['Europa börjar i byn', 'scheduled', { publish_at: '2027-01-15T07:00:00+00:00' }],
      [
        'Frihet kräver kunskap',
        'published',
        { publish_at: AT, article_address: '/articles/frihet-kraver-kunskap' },
      ],
    ];
    cy.then(() => {
      stub.texts.push(
        ...texts.map(([headline, state, part], index) => ({
          id: `b0000000-0000-4000-8000-00000000001${index}`,
          revision: 1,
          state,
          saved_at: AT,
          content: { ...CONTENT, headline },
          ...part,
        })),
      );
    });
    openList();
    shot('16-alla-lagen', 'fullPage');
  });

  it('declined', () => {
    add({
      state: 'declined',
      delete_on: '2027-12-15',
      record: {
        kind: 'declined',
        at: AT,
        comment: 'Vi har nyss haft en text om samma sak. Skicka gärna in en annan!',
        publish_at: null,
      },
    });
    cy.visit(`/redaktion/texter/${ID}`);
    cy.signInAsContributor();
    get('from-editors').should('be.visible');
    withoutFocus();
    shot('25-avbojd');
  });

  it('published', () => {
    add({ state: 'published', publish_at: AT, article_address: '/articles/biblioteket' });
    openList();
    shot('18-publicerad');
    narrow('18-publicerad');
    get('text-row-link').click();
    get('change-text').should('be.visible');
    withoutFocus();
    shot('27-publicerad-text');
    get('change-text').click();
    get('edit-body').invoke('val', '').type(CONTENT.body.replace('tisdag', 'onsdag'), { delay: 0 });
    get('edit-explanation').type('Mötet var på en onsdag. Jag hade skrivit fel dag.', { delay: 0 });
    withoutFocus();
    get('edit-explanation').scrollIntoView({ offset: { top: -200, left: 0 } });
    shot('29-forklara-andringen');
  });

  it('a draft again', () => {
    add({
      once_public: true,
      taken_down_at: AT,
      take_down_unseen: true,
      record: { kind: 'taken_down', at: AT, comment: null, publish_at: AT },
    });
    openList();
    get('taken-down').should('be.visible');
    shot('28-utkast-igen');
  });
});
