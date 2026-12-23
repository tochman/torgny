// The editor tool at /redaktion: what only a real browser can show. Who may do what is tested in
// the database (supabase/tests/).
import { diffText } from '../../src/editorial/versions.ts';
import type { EditorialStub } from '../support/editorialStub.ts';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);
const FIRST_ARTICLE = '/redaktion/artiklar/a0000000-0000-4000-8000-000000000001';

describe('The editor tool', () => {
  let stub: EditorialStub;

  beforeEach(() => {
    cy.stubArticlesApi();
    cy.stubEditorial().then((made) => {
      stub = made;
    });
  });

  const open = (path = '/redaktion') => {
    cy.visit(path);
    cy.signInAsEditor();
  };
  const callsOf = (name: string) => stub.calls.filter((call) => call.name === name);

  /** Presses Tab until the field or button has focus, as somebody without a mouse does. */
  const tabTo = (testId: string, presses = 60): void => {
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().then(($element) => {
      if ($element.attr('data-testid') === testId) return;
      expect(presses, `Tab presses left to reach ${testId}`).to.be.greaterThan(0);
      tabTo(testId, presses - 1);
    });
  };

  it('writes, formats, adds an image, previews and publishes by keyboard alone (NFR3, FR3 to FR7)', () => {
    cy.visit('/redaktion');
    get('sign-in-form').should('be.visible');
    tabTo('sign-in-email');
    cy.focused().type('anna@example.org');
    tabTo('sign-in-password');
    cy.focused().type('ett långt lösenord{enter}');

    get('article-row').should('have.length', 1);
    tabTo('new-article');
    cy.press(Cypress.Keyboard.Keys.ENTER);
    get('edit-headline').should('be.visible');
    tabTo('edit-headline');
    cy.focused().type('Är detta nytt?');
    get('edit-slug').should('have.value', 'ar-detta-nytt');
    get('save-state').should('have.text', 'Ej sparade ändringar');

    // A bold word by the keys, and a list by its button.
    tabTo('edit-body');
    cy.focused().type('Ett viktigt ord.');
    // Cypress cannot select with Shift and the arrow keys.
    cy.focused().then(($field) => ($field[0] as HTMLTextAreaElement).setSelectionRange(4, 11));
    cy.focused().type('{ctrl}b');
    cy.focused().should('have.value', 'Ett **viktigt** ord.');
    cy.focused().type('{moveToEnd}{enter}{enter}En punkt');
    get('format-bullets').focus();
    cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.focused().should('have.attr', 'data-testid', 'edit-body');
    cy.focused().should('have.value', 'Ett **viktigt** ord.\n\n- En punkt');

    // An image: focus goes into the dialog, and the file is drawn again, smaller, without what
    // else it held. The browser's own file window cannot be opened here.
    get('format-image').focus();
    cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.focused().should('have.attr', 'data-testid', 'image-file');
    cy.window()
      .then(
        (win) =>
          new Cypress.Promise<ArrayBuffer>((resolve) => {
            const canvas = win.document.createElement('canvas');
            canvas.width = 3200;
            canvas.height = 2000;
            canvas.getContext('2d')?.fillRect(0, 0, 900, 900);
            canvas.toBlob((blob) => void blob?.arrayBuffer().then(resolve), 'image/png');
          }),
      )
      .then((png) => {
        const contents = Cypress.Buffer.concat([
          Cypress.Buffer.from(png),
          Cypress.Buffer.from('HEMLIG-POSITION'),
        ]);
        get('image-file').selectFile({
          contents,
          fileName: 'min-semester.png',
          mimeType: 'image/png',
        });
      });
    get('image-file-status').should('have.text', 'Bilden är uppladdad.');
    cy.then(() => {
      expect(stub.uploads).to.have.length(1);
      expect(stub.uploads[0]).to.contain('WEBP');
      expect(stub.uploads[0]).not.to.contain('HEMLIG-POSITION');
      expect(stub.uploads[0]).not.to.contain('min-semester');
    });
    tabTo('image-alt');
    cy.focused().type('En tom yta');
    tabTo('image-credit');
    cy.focused().type('Foto: Anna Ek{enter}');
    get('image-dialog').should('not.exist');
    cy.focused()
      .should('have.attr', 'data-testid', 'edit-body')
      .invoke('val')
      .should('match', /- En punkt\n\n!\[En tom yta\]\(http.*\.webp\) \| Foto: Anna Ek$/);
    // Only https images and the site's own can be published, and this build talks to
    // http://localhost. The rest of the test uses one of the site's own.
    get('edit-body').type(
      '{selectAll}Ett **viktigt** ord.\n\n- En punkt\n\n![En tom yta](/images/sample/turbines.webp) | Foto: Anna Ek',
    );

    // Publishing says what is missing, and each problem leads to its field.
    get('publish-now').focus();
    cy.press(Cypress.Keyboard.Keys.SPACE);
    get('problem-list').find('li').should('have.length', 3);
    get('problem-language').focus();
    cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.focused().should('have.attr', 'data-testid', 'edit-language');
    cy.press(Cypress.Keyboard.Keys.DOWN);
    get('edit-language').should('have.value', 'sv');
    tabTo('edit-contributor');
    cy.press(Cypress.Keyboard.Keys.DOWN);
    get('edit-contributor').should('not.have.value', '');
    tabTo('edit-section-politik');
    cy.press(Cypress.Keyboard.Keys.SPACE);
    get('edit-section-politik').should('be.checked');
    get('problem-list').should('not.exist');

    get('preview').focus();
    cy.press(Cypress.Keyboard.Keys.SPACE);
    get('preview-banner').should('contain.text', 'Förhandsgranskning');
    get('article-headline').should('have.text', 'Är detta nytt?');
    get('article-body').find('strong').should('have.text', 'viktigt');
    get('article-body').find('ul li').should('have.length', 1);
    get('article-figure').find('img').should('have.attr', 'alt', 'En tom yta');
    cy.focused().should('have.attr', 'data-testid', 'preview-back');
    cy.press(Cypress.Keyboard.Keys.SPACE);

    get('publish-now').focus();
    cy.press(Cypress.Keyboard.Keys.SPACE);
    get('publish-message').should('have.text', 'Artikeln är publicerad.');
    get('save-state').should('have.text', 'Sparad');
    get('edit-slug').should('have.attr', 'readonly');
    cy.location('pathname').should('match', /^\/redaktion\/artiklar\/[0-9a-f-]{36}$/);
    cy.then(() => {
      expect(callsOf('editorial_save')).to.have.length(1);
      expect(callsOf('editorial_publish')[0]?.args).to.include({
        p_action: 'publish',
        p_revision: 1,
      });
    });
  });

  it('undoes what a formatting button did (FR4.1)', () => {
    open(FIRST_ARTICLE);
    get('edit-body')
      .invoke('val')
      .then((before) => {
        get('edit-body').type('{selectAll}');
        get('format-italic').click();
        get('edit-body').should('not.have.value', before);
        cy.document().then((doc) => doc.execCommand('undo'));
        get('edit-body').should('have.value', before);
      });
  });

  it('schedules in Swedish time (FR7.3)', () => {
    open('/redaktion/artiklar/ny');
    get('edit-headline').type('Till jul');
    get('edit-body').type('Text.');
    get('edit-language').select('sv');
    get('edit-contributor').select(1);
    get('edit-section-eu').check();
    get('publish-choose-time').click();
    get('publish-date').type('2030-12-24');
    get('publish-time').type('15:00');
    get('publish-schedule').click();
    get('publish-state').should('contain.text', '24 december 2030 kl. 15:00, svensk tid');
    cy.then(() => {
      expect(callsOf('editorial_publish')[0]?.args.p_publish_at).to.equal(
        '2030-12-24T14:00:00.000Z',
      );
    });
  });

  it('asks before the back button, a link or the forward button leaves unsaved changes (FR3.6)', () => {
    const questions: string[] = [];
    let answer = false;
    cy.on('window:confirm', (text) => {
      questions.push(text);
      return answer;
    });
    open();
    get('article-row-link').click();
    get('edit-headline').type(' nu');

    cy.go('back');
    cy.wrap(questions).should('have.length', 1);
    cy.location('pathname').should('eq', FIRST_ARTICLE);
    get('edit-headline').should('have.value', 'Europas energipolitik kräver nya prioriteringar nu');

    // It asks every time, and the way back is still there.
    cy.go('back');
    cy.wrap(questions).should('have.length', 2);
    cy.location('pathname').should('eq', FIRST_ARTICLE);
    get('nav-contributors').click();
    cy.wrap(questions).should('have.length', 3);
    cy.location('pathname').should('eq', FIRST_ARTICLE);

    cy.then(() => {
      answer = true;
    });
    cy.go('back');
    cy.location('pathname').should('eq', '/redaktion');
    get('article-row').should('have.length', 1);

    // Nothing is unsaved now, so nothing is asked.
    cy.go('forward');
    get('edit-headline').should('have.value', 'Europas energipolitik kräver nya prioriteringar');
    cy.go('back');
    get('article-row').should('have.length', 1);
    cy.wrap(questions).should('have.length', 4);
  });

  it('keeps the text when the session ends, until the editor has signed in again (FR1.7)', () => {
    open(FIRST_ARTICLE);
    get('edit-headline').type(' nu');
    cy.then(() => stub.endSession());
    get('save').click();
    get('session-expired')
      .should('be.visible')
      .and('contain.text', 'Texten du arbetar med finns kvar');
    cy.checkSeriousA11y();
    cy.signInAsEditor();
    get('session-expired').should('not.exist');
    get('edit-headline').should('have.value', 'Europas energipolitik kräver nya prioriteringar nu');
    get('save').click();
    get('save-state').should('have.text', 'Sparad');
  });

  it('does not overwrite what somebody else has saved (FR3.8)', () => {
    open(FIRST_ARTICLE);
    get('edit-headline').type(' nu');
    cy.then(() => stub.saveAsSomebodyElse('a0000000-0000-4000-8000-000000000001'));
    get('save').click();
    get('conflict').should('contain.text', 'Erik Lund ändrade artikeln');
    get('edit-headline').should('have.value', 'Europas energipolitik kräver nya prioriteringar nu');
    cy.checkSeriousA11y();
    get('conflict-load').click();
    get('edit-headline').should('have.value', 'Europas energipolitik kräver nya prioriteringar');
  });

  /** Opens the earlier versions by keyboard: Publishing may lie over the button while it is in view. */
  const openVersions = () => {
    get('versions-open').focus();
    cy.press(Cypress.Keyboard.Keys.SPACE);
    get('version-choice').should('be.visible');
  };

  it('compares with an earlier version, puts it back in the form and saves it (US-0609)', () => {
    const headline = 'Europas energipolitik kräver nya prioriteringar';
    open(FIRST_ARTICLE);
    get('edit-headline').type(' nu');
    get('publish-changes').click();
    get('publish-message').should('have.text', 'Ändringarna är publicerade.');

    openVersions();
    get('version-same').should('be.visible');
    get('version-choice').select('1');
    get('version-text').find('ins').should('contain.text', 'nu');
    cy.checkSeriousA11y();
    // What is in the form is published, so nothing is lost and nothing is asked.
    get('version-restore').click();
    get('versions-dialog').should('not.exist');
    get('edit-headline').should('have.value', headline);
    get('save-state').should('have.text', 'Ej sparade ändringar');
    cy.focused().should('contain.text', 'Den tidigare versionen står nu i formuläret.');
    cy.then(() => expect(callsOf('editorial_save')).to.have.length(1));

    get('save').click();
    get('save-state').should('have.text', 'Sparad');
    get('version-restored').should('not.exist');
    cy.then(() => {
      const saved = callsOf('editorial_save')[1]?.args.p_article as Record<string, unknown>;
      expect(saved.headline).to.equal(headline);
      expect(callsOf('editorial_publish')).to.have.length(1);
    });
  });

  it('links a translation to its original, warns when the text changes, and removes the link (US-0103)', () => {
    const originalHeadline = 'Europas energipolitik kräver nya prioriteringar';
    open();
    get('new-article').click();
    get('edit-headline').type('European energy policy');
    get('edit-language').select('en');
    get('save').click();
    get('save-state').should('have.text', 'Sparad');

    get('section-translation-toggle').click();
    get('translation-original').select(`${originalHeadline} (Publicerad)`);
    get('translation-mark').select('machine');
    get('translation-connect').click();
    get('translation-message').should('have.text', 'Artiklarna är kopplade.');
    get('translation-other-link').should('have.text', originalHeadline);
    get('section-translation-summary').should('have.text', 'Översättning, maskinöversatt');
    get('edit-language').find('option').should('have.length', 1);

    // Another text than the one that was marked: a warning until the mark is set again.
    get('edit-headline').type(' now');
    get('save').click();
    get('translation-changed').should('contain', 'Översättningens text har ändrats');
    for (const [width, height] of [
      [320, 640],
      [834, 1112],
      [1280, 800],
      [1920, 1080],
    ] as const) {
      cy.viewport(width, height);
      for (const language of ['en', 'sv']) {
        get(`language-switch-${language}`).click();
        cy.get('html').should('have.attr', 'lang', language);
        get('translation-changed').scrollIntoView().should('be.visible');
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
      }
    }
    get('translation-mark').select('reviewed');
    get('translation-set-mark').click();
    get('translation-changed').should('not.exist');
    get('translation-marked').should('contain', 'granskad av redaktionen');

    // From the original's page, which says what it is, the link can be removed.
    get('translation-other-link').click();
    get('edit-headline').should('have.value', originalHeadline);
    get('section-translation-summary').should('have.text', 'Original');
    get('translation-remove').click();
    get('confirm-ok').click();
    get('translation-message').should('have.text', 'Kopplingen är borttagen.');
    get('section-translation-summary').should('have.text', 'Inte kopplad till någon annan artikel');
  });

  it('enters a report, publishes a correction, closes the report and finds both in the list (US-0607)', () => {
    open(FIRST_ARTICLE);
    get('section-corrections-toggle').click();
    get('report-summary').type('Andelen vindkraft är fel.');
    get('report-save').click();
    get('corrections-message').should('have.text', 'Anmälan är sparad.');
    get('report').should('contain', 'Andelen vindkraft är fel.');

    get('correction-what').type('Andelen är 17 procent, inte 71 procent.');
    get('correction-why').type('Siffrorna hade bytt plats.');
    get('correction-report').find('option').should('have.length', 2);
    get('correction-report')
      .find('option')
      .eq(1)
      .invoke('val')
      .then((id) => {
        get('correction-report').select(String(id));
      });
    get('correction-publish').click();
    get('confirm-dialog').should('be.visible');
    cy.checkSeriousA11y();
    get('confirm-ok').click();
    get('corrections-message').should('contain', 'Läsarna ser den nu.');
    // The correction stands beside the article, which is not changed by it (FR4.3).
    cy.then(() => {
      expect(callsOf('editorial_save')).to.have.length(0);
      expect(callsOf('editorial_publish')).to.have.length(0);
    });

    get('report-close').click();
    get('report-outcome').select('corrected');
    get('report-note').type('Rättat i texten.');
    cy.checkSeriousA11y();
    get('confirm-ok').click();
    get('report-state').should('have.text', 'Avslutad: Artikeln är rättad');
    get('section-corrections-summary').should('contain', 'Öppna anmälningar: 0');

    const sizes = [
      [320, 640],
      [834, 1112],
      [1280, 800],
      [1920, 1080],
    ] as const;
    const checkEverySize = (testId: string) => {
      for (const [width, height] of sizes) {
        cy.viewport(width, height);
        for (const language of ['en', 'sv']) {
          get(`language-switch-${language}`).click();
          cy.get('html').should('have.attr', 'lang', language);
          get(testId).scrollIntoView().should('be.visible');
          cy.assertNoHorizontalScroll();
          cy.checkSeriousA11y();
        }
      }
    };
    checkEverySize('correction');

    // In the preview the link by the date leads to the correction on the same page (FR4.6).
    get('preview').click();
    get('article-corrected').click();
    cy.focused().should('have.attr', 'data-testid', 'article-corrections');
    get('preview-back').click();

    get('nav-reports').click();
    get('report-row').should('have.length', 1);
    get('correction-row').should('contain', 'Efter anmälan: Andelen vindkraft är fel.');
    checkEverySize('correction-row');
    get('reports-show').select('open');
    get('report-row').should('not.exist');
  });

  it('compares two entirely different texts of 5,000 words within a second (US-0609 NFR4)', () => {
    // Timed here: the limit is for a browser, and coverage measurement slows the code in Vitest.
    const text = (word: string) => Array.from({ length: 5_000 }, (_, n) => `${word}${n}`).join(' ');
    const before = text('a');
    const after = text('b');
    const started = performance.now();
    const pieces = diffText(before, after);
    expect(performance.now() - started, 'milliseconds').to.be.lessThan(1000);
    expect(pieces.map(({ kind }) => kind)).to.deep.equal(['removed', 'added']);
  });

  it('shows nothing after signing out, not with the back button either (FR1.2)', () => {
    open();
    get('article-row-link').click();
    get('edit-headline').should('be.visible');
    get('sign-out').click();
    get('sign-in-form').should('be.visible');
    cy.go('back');
    get('sign-in-form').should('be.visible');
    get('article-row').should('not.exist');
    cy.reload();
    get('sign-in-form').should('be.visible');
    cy.window().then((win) =>
      expect(Object.keys(win.localStorage)).not.to.include('torgny.editorial'),
    );
  });

  it('has the spacing that only the tool uses (NFR4)', () => {
    // These classes are on no public page, so a fault in editorial.css removes them without an error.
    open(FIRST_ARTICLE);
    get('nav-articles').parent().should('have.css', 'column-gap', '20px');
    get('publish-panel').should('have.css', 'padding-top', '18px');
  });

  it('gives the author box its full width when there is no portrait (FR6.1)', () => {
    open(FIRST_ARTICLE);
    get('preview').click();
    get('author-box').find('img').should('not.exist');
    get('author-box').find('h2').invoke('outerWidth').should('be.greaterThan', 400);
  });

  it('is not fetched by a public page (NFR2)', () => {
    const fetched = (win: Window) =>
      win.performance.getEntriesByType('resource').filter(({ name }) => /EditorialApp/.test(name))
        .length;
    cy.visit('/');
    get('site-menu').should('exist');
    cy.window().then((win) => expect(fetched(win)).to.equal(0));
    cy.visit('/redaktion');
    get('sign-in-form').should('be.visible');
    cy.window().then((win) => expect(fetched(win)).to.be.greaterThan(0));
    cy.get('head meta[name="robots"]').should('have.attr', 'content', 'noindex, nofollow');
  });

  for (const [width, height] of [
    [320, 640],
    [834, 1112],
    [1280, 800],
    [1920, 1080],
  ] as const) {
    it(`fits and is accessible at ${width} px in both languages (NFR3, NFR4, NFR5)`, () => {
      const check = () => {
        for (const language of ['en', 'sv']) {
          get(`language-switch-${language}`).click();
          cy.get('html').should('have.attr', 'lang', language);
          cy.assertNoHorizontalScroll();
          cy.checkSeriousA11y();
        }
      };
      cy.viewport(width, height);
      cy.visit('/redaktion');
      get('sign-in-form').should('be.visible');
      check();
      cy.signInAsEditor();
      get('article-row').should('be.visible');
      check();

      get('article-row-link').click();
      get('edit-headline').should('be.visible');
      get('edit-language').select('');
      get('publish-changes').click();
      get('problem-list').should('be.visible');
      check();
      get('edit-language').select('sv');
      for (const button of ['format-link', 'format-image']) {
        get(button).click();
        cy.get('dialog[open]').should('be.visible');
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
        cy.get('body').type('{esc}');
        cy.get('dialog[open]').should('not.exist');
      }
      // An earlier version, with a marked word and another field that differs (US-0609 NFR2, NFR3).
      get('edit-headline').type(' nu');
      get('edit-topic').type(' och klimat');
      for (const language of ['en', 'sv']) {
        get(`language-switch-${language}`).click();
        openVersions();
        get('version-text').find('ins').should('be.visible');
        get('version-field-topic').scrollIntoView().should('be.visible');
        get('versions-dialog').should(($dialog) => {
          expect($dialog[0]?.scrollWidth).to.be.at.most($dialog[0]?.clientWidth ?? 0);
        });
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
        cy.get('body').type('{esc}');
        cy.get('dialog[open]').should('not.exist');
      }
      // Put back, the form is as it is stored again.
      openVersions();
      get('version-restore').click();
      get('confirm-dialog').should('be.visible');
      cy.checkSeriousA11y();
      get('confirm-ok').click();
      get('save-state').should('have.text', 'Sparad');

      get('preview').click();
      get('article-preview').should('be.visible');
      cy.assertNoHorizontalScroll();
      cy.checkSeriousA11y();
      get('preview-back').click();

      // Nothing is different from what is stored, so nothing is asked.
      get('nav-contributors').click();
      get('contributor-row').should('have.length.at.least', 1);
      check();
      get('contributor-add').click();
      get('contributor-dialog').should('be.visible');
      cy.assertNoHorizontalScroll();
      cy.checkSeriousA11y();
    });
  }
});
