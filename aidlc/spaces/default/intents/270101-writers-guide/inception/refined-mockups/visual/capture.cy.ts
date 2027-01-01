// Takes the pictures of the tool for the mockups, with the tests' made-up people (NFR1).
import { CONTRIBUTOR, type EditorialStub, LINK_CODE } from '../../../../../../../../cypress/support/editorialStub.ts';
import { CONTRIBUTOR_TERMS_VERSION } from '../../../../../../../../src/domain/contributorTerms.ts';

const get = (id: string) => cy.get(`[data-testid="${id}"]`);
const ID = 'b0000000-0000-4000-8000-000000000001';
const CONTENT = {
  language: 'sv',
  headline: 'Biblioteket är mer än böcker',
  standfirst: 'I vår by är biblioteket den sista platsen där alla möts. Den är värd att betala för.',
  body: 'En tisdag i november är det fullt vid borden. Någon läser tidningen, någon får hjälp med en blankett.\n\n## En plats för alla\n\nFå andra rum är öppna för var och en, utan att man måste köpa något. Det är en **liten** kostnad för kommunen och en stor sak för byn.',
  suggested_format: 'column',
  suggested_section: 'debatt',
};
const shot = (name: string) => {
  cy.document().then((doc) => Promise.all([doc.fonts.ready, ...doc.getAnimations().map((a) => a.finished)]));
  cy.screenshot(name, { capture: 'viewport', overwrite: true });
};

describe('guide', () => {
  let stub: EditorialStub;
  beforeEach(() => {
    cy.stubArticlesApi();
    cy.stubEditorial().then((made) => { stub = made; });
  });
  const add = (part: Record<string, unknown>, content = {}) =>
    cy.then(() => {
      stub.texts.unshift({ id: ID, revision: 1, state: 'draft', saved_at: '2026-12-15T11:00:00+00:00', content: { ...CONTENT, ...content }, ...part });
    });

  it('joining', () => {
    cy.visit('/skribenter');
    cy.contains('h1', 'Saknar du').should('be.visible');
    shot('01-skribenter');
    cy.then(() => { stub.terms = { version: CONTRIBUTOR_TERMS_VERSION, first: true }; });
    cy.visit(`/redaktion/losenord#kod=${LINK_CODE}`);
    get('password-field').type(CONTRIBUTOR.password);
    shot('02-losenord');
    get('password-field').type('{enter}');
    cy.contains('h1', 'Innan du skriver').should('be.visible');
    shot('03-villkor');
    get('terms-accept').scrollIntoView();
    shot('04-villkor-godkann');
    get('terms-accept').click();
    get('first-text').should('be.visible');
    shot('05-mina-texter-tom');
  });

  it('writing', () => {
    cy.visit('/redaktion/texter/ny');
    cy.signInAsContributor();
    get('edit-headline').should('be.visible');
    shot('06-ny-text');
    get('edit-language').select('sv');
    get('edit-suggested-format').select('column');
    get('edit-suggested-section').select('debatt');
    get('edit-headline').type(CONTENT.headline, { delay: 0 });
    get('edit-standfirst').type(CONTENT.standfirst, { delay: 0 });
    shot('07-rubrik-ingress');
    get('edit-body').invoke('val', '').type(CONTENT.body, { delay: 0 });
    get('format-bold').scrollIntoView({ offset: { top: -140, left: 0 } });
    shot('08-text');
    get('save').click();
    get('save-state').should('contain.text', 'Sparad');
    get('format-image').click();
    get('image-dialog').should('be.visible');
    cy.get('[data-testid="image-dialog"] input[type="text"], [data-testid="image-dialog"] input:not([type])').first().type('Bord och bokhyllor i byns bibliotek', { delay: 0 });
    shot('09-bild');
    get('image-cancel').click();
    get('preview').click();
    cy.contains('Så här ser texten ut').should('be.visible');
    shot('10-forhandsgranska');
    cy.contains('button', 'Tillbaka till texten').click();
    cy.scrollTo('top');
    shot('11-klar');
    get('submit').click();
    get('text-submitted').should('be.visible').scrollIntoView();
    cy.scrollTo('top');
    shot('12-inskickad');
    get('to-texts').click();
    get('text-row').should('be.visible');
    shot('13-lista-vantar');
  });

  it('missing', () => {
    add({}, { standfirst: '', language: null });
    cy.visit(`/redaktion/texter/${ID}`);
    cy.signInAsContributor();
    get('submit').click();
    get('not-submitted').should('be.visible');
    shot('14-saknas');
  });

  it('returned', () => {
    add({ state: 'waiting' });
    cy.visit(`/redaktion/inkommet/${ID}`);
    cy.signInAsEditor();
    get('submission-return').click();
    get('decision-comment').type('Fin text! Berätta också vad du vill att kommunen gör, så blir slutet starkare.', { delay: 0 });
    shot('15-redaktor-returnera');
    get('decision-send').click();
    get('inbox-decided').should('be.visible');
    get('sign-out').click();
    cy.signInAsContributor();
    cy.contains('main a', 'Till mina texter').click();
    get('text-row').should('be.visible');
    shot('16-lista-returnerad');
    get('text-row-link').click();
    get('from-editors').should('be.visible');
    shot('17-returnerad');
  });

  it('published', () => {
    add({ state: 'published' });
    cy.visit('/redaktion');
    cy.signInAsContributor();
    get('text-row').should('be.visible');
    shot('18-publicerad');
  });
});
