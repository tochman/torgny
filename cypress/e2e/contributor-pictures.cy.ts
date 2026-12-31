// A contributor adds pictures of their own, looks at the preview, and deletes a draft (US-0201): what only a
// real browser can show. Who may open which picture is tested in the database (supabase/tests/), and with real
// files in contributorWriting.integration.test.ts.
import type { EditorialStub } from '../support/editorialStub.ts';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);
const TEXT_ID = 'b0000000-0000-4000-8000-000000000001';
const TEXT = `/redaktion/texter/${TEXT_ID}`;
const PICTURE = `/bilder/${TEXT_ID}/8f0e1c52-3b7a-4d7e-9a51-0c2f6d9b1e34.webp`;
/** One long word, as they can be in Swedish. */
const HEADLINE = 'Kommunalförbundssamverkansöverenskommelserna';

describe("A contributor's own pictures", () => {
  let stub: EditorialStub;

  beforeEach(() => {
    cy.stubArticlesApi();
    cy.stubEditorial().then((made) => {
      stub = made;
    });
  });

  const addText = (part: Record<string, unknown> = {}, content: Record<string, unknown> = {}) =>
    cy.then(() => {
      stub.texts.push({
        id: TEXT_ID,
        revision: 1,
        state: 'draft',
        saved_at: '2026-12-15T11:00:00+00:00',
        content: {
          language: 'sv',
          headline: HEADLINE,
          standfirst: 'Kort om byn.',
          body: 'Ett **viktigt** ord.',
          suggested_format: 'column',
          suggested_section: 'eu',
          ...content,
        },
        ...part,
      });
    });
  const withPictures = {
    lead_image_url: PICTURE,
    lead_image_alt: 'En by vid vattnet',
    lead_image_credit: 'Foto: Nils Prov',
    body: `Ett **viktigt** ord.\n\n![En skola](${PICTURE}) Skolan | Foto: Nils Prov`,
  };
  const open = (path = TEXT) => {
    cy.visit(path);
    cy.signInAsContributor();
  };
  /** Chooses a picture that the browser has drawn, with something else hidden in the file. */
  const choosePicture = (testId: string) =>
    cy
      .window()
      .then(
        (win) =>
          new Cypress.Promise<ArrayBuffer>((resolve) => {
            const canvas = win.document.createElement('canvas');
            canvas.width = 320;
            canvas.height = 200;
            canvas.getContext('2d')?.fillRect(0, 0, 90, 90);
            canvas.toBlob((blob) => void blob?.arrayBuffer().then(resolve), 'image/png');
          }),
      )
      .then((png) =>
        get(testId).selectFile({
          contents: Cypress.Buffer.concat([
            Cypress.Buffer.from(png),
            Cypress.Buffer.from('HEMLIG-POSITION'),
          ]),
          fileName: 'min-semester.png',
          mimeType: 'image/png',
        }),
      );
  /** The picture is on the page, and the browser could draw it. */
  const isDrawn = ($image: JQuery<HTMLElement>) => {
    const image = $image[0] as HTMLImageElement;
    expect(image.src).to.match(/^blob:/);
    expect(image.naturalWidth).to.be.greaterThan(0);
  };

  it('saves a new text for its first picture, which has no hidden data (US2.3)', () => {
    open('/redaktion/texter/ny');
    get('edit-headline').type('Därför behövs byn');
    choosePicture('lead-image');
    get('lead-image-status').should('have.text', 'Bilden är uppladdad.');
    get('saved-for-picture').should('be.visible');
    cy.location('pathname').should('match', /\/redaktion\/texter\/[0-9a-f-]{36}$/);
    get('edit-headline').should('have.value', 'Därför behövs byn');
    get('lead-image-shown').should(isDrawn);
    cy.then(() => {
      expect(stub.uploads).to.have.length(1);
      expect(stub.uploads[0]).to.contain('WEBP');
      expect(stub.uploads[0]).not.to.contain('HEMLIG-POSITION');
      expect(stub.uploads[0]).not.to.contain('min-semester');
    });
  });

  it('must describe a picture before the text is submitted (US3.1)', () => {
    addText();
    open();
    choosePicture('lead-image');
    get('edit-lead-image-alt').should('be.visible');
    get('submit').click();
    get('problem-list').should('contain.text', 'Beskriv huvudbilden.');
    get('problem-lead-image-alt').click();
    cy.focused().should('have.attr', 'data-testid', 'edit-lead-image-alt').type('En by');
    get('submit').click();
    get('text-submitted').should('be.visible');
    get('picture-to-read').find('img').should('have.attr', 'alt', 'En by').and(isDrawn);
  });

  it('puts a picture in the text by keyboard, and has no Wikimedia Commons (US2.3)', () => {
    addText();
    open();
    get('edit-body').should('be.visible');
    get('format-image').focus();
    cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.focused().should('have.attr', 'data-testid', 'image-file');
    get('image-commons').should('not.exist');
    choosePicture('image-file');
    get('image-file-status').should('have.text', 'Bilden är uppladdad.');
    get('image-alt').type('En skola{enter}');
    get('image-dialog').should('not.exist');
    cy.focused()
      .should('have.attr', 'data-testid', 'edit-body')
      .invoke('val')
      .should('match', new RegExp(`!\\[En skola\\]\\(/bilder/${TEXT_ID}/[0-9a-f-]{36}\\.webp\\)`));
  });

  it('keeps the picture that is there when another file is refused (US2.3)', () => {
    addText({}, withPictures);
    open();
    get('lead-image-shown').should(isDrawn);
    get('lead-image').selectFile({
      contents: Cypress.Buffer.from('inte en bild'),
      fileName: 'text.pdf',
      mimeType: 'application/pdf',
    });
    cy.contains('Filen är inte en JPEG-, PNG- eller WebP-bild.').should('be.visible');
    get('lead-image-shown').should(isDrawn);
    get('edit-lead-image-alt').should('have.value', 'En by vid vattnet');
    get('save-state').should('contain.text', 'Sparad');
    cy.then(() => expect(stub.uploads).to.have.length(0));
  });

  it('shows what is not saved yet in the preview, with the pictures (US2.4)', () => {
    addText({}, withPictures);
    open();
    get('edit-standfirst').type(' Och mer.');
    get('preview').click();
    get('preview-banner').should('be.visible');
    cy.location('pathname').should('eq', TEXT);
    cy.contains('Kort om byn. Och mer.').should('be.visible');
    for (const alt of ['En by vid vattnet', 'En skola']) {
      cy.get(`img[alt="${alt}"]`).scrollIntoView().should(isDrawn);
    }
    get('preview-back').click();
    cy.focused().should('have.attr', 'data-testid', 'preview');
    get('save-state').should('have.text', 'Ej sparade ändringar');
    cy.then(() => {
      expect(stub.calls.filter(({ name }) => name === 'contributor_save')).to.have.length(0);
    });
  });

  it('deletes a draft after a question, and says so above the list (US2.2, US2.5)', () => {
    addText();
    addText(
      { id: 'b0000000-0000-4000-8000-000000000002', state: 'published', once_public: true },
      { headline: 'Den andra' },
    );
    cy.then(() => Object.assign(stub.texts[1]!, { article_address: '/articles/den-andra' }));
    open();
    get('delete-text').click();
    get('delete-dialog').should('contain.text', HEADLINE);
    cy.press(Cypress.Keyboard.Keys.ESC);
    get('delete-dialog').should('not.exist');
    cy.focused().should('have.attr', 'data-testid', 'delete-text');
    get('delete-text').click();
    get('delete-confirm').click();

    get('text-deleted').should('have.text', 'Texten är raderad.');
    cy.location('pathname').should('eq', '/redaktion');
    get('text-row').should('have.length', 1).and('contain.text', 'Den andra');
    get('open-on-site').should('have.attr', 'href', '/articles/den-andra');
    // Said once: not when the list is opened again.
    get('text-row-link').click();
    get('read-text').should('be.visible');
    get('delete-text').should('not.exist');
    get('to-texts').click();
    get('text-row').should('be.visible');
    get('text-deleted').should('not.exist');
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
      addText({}, withPictures);
      addText(
        {
          id: 'b0000000-0000-4000-8000-000000000002',
          state: 'declined',
          delete_on: '2027-12-15T11:00:00+00:00',
        },
        withPictures,
      );
      addText({
        id: 'b0000000-0000-4000-8000-000000000003',
        state: 'published',
        once_public: true,
        article_address: '/articles/den-andra',
      });
      open('/redaktion');
      get('text-row').should('have.length', 3);
      check();
      get('text-row-link').eq(1).click();
      get('picture-to-read').should('have.length', 2);
      check();
      get('to-texts').click();
      get('text-row-link').eq(0).click();
      get('lead-image-shown').should(isDrawn);
      check();
      get('delete-text').click();
      get('delete-dialog').should('be.visible');
      checkOnce();
      get('delete-cancel').click();
      get('preview').click();
      get('preview-banner').should('be.visible');
      checkOnce();
    });
  }
});
