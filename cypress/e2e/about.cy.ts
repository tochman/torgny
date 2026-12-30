// About page and contact (US-0110, FR3 and FR4), and the editorial line (US-0711 FR1), end to end.
import { EDITORIAL_LINE } from '../../supabase/functions/_shared/editorialLine.ts';

const LINE = '/redaktionell-linje';

describe('About page', () => {
  beforeEach(() => {
    cy.stubArticlesApi();
  });

  it('is linked from the footer and shown in both languages (FR3.1, FR3.3)', () => {
    cy.visit('/eu');
    cy.get('[data-testid="footer-about"]').click();
    cy.location('pathname').should('eq', '/om-torgny');
    cy.window().its('scrollY').should('eq', 0);
    cy.get('h1').should('have.length', 1).and('contain', 'Om Torgny');
    cy.title().should('eq', 'Om Torgny – Torgny');
    cy.get('[data-testid="header-language-switch-en"]').click();
    cy.get('h1').should('contain', 'About Torgny');
    cy.title().should('eq', 'About Torgny – Torgny');
    cy.get('[data-testid="about-contributors-link"]').click();
    cy.location('pathname').should('eq', '/skribenter');
  });

  it('goes to the contact section from "Kontakt", also on the page itself (FR4.1)', () => {
    cy.viewport(390, 844);
    cy.visit('/eu');
    cy.get('[data-testid="footer-contact"]').click();
    cy.location('hash').should('eq', '#kontakt');
    cy.focused().should('have.attr', 'id', 'kontakt');
    cy.get('#kontakt').should('contain', 'mejla torgny-magasin@auctum.se.');

    cy.scrollTo('top');
    cy.get('[data-testid="footer-contact"]').click();
    cy.focused().should('have.attr', 'id', 'kontakt');
    cy.get('#kontakt').then(($section) => {
      const { top, bottom } = $section[0]!.getBoundingClientRect();
      expect(top, 'section in view').to.be.within(-1, 844);
      expect(bottom, 'section in view').to.be.greaterThan(100);
    });
  });

  it('shows the company and the form in both languages, when the content service fails (US-1007 FR3.1, US-1013 FR1.1, FR1.4)', () => {
    cy.stubArticlesApi({ failing: ['get', 'list', 'filters', 'home', 'contributor'] });
    cy.visit('/skribenter');
    cy.get('[data-testid="footer-contact"]').click();
    cy.focused().should('have.attr', 'id', 'kontakt');
    for (const [language, company, tip] of [
      ['sv', 'Torgny ges ut av Auctum Solutions AB, org.nr 556486-3206', 'Nyhetstips'],
      [
        'en',
        'Torgny is published by Auctum Solutions AB, company registration number 556486-3206',
        'News tip',
      ],
    ] as const) {
      cy.get(`[data-testid="header-language-switch-${language}"]`).click();
      cy.get('html').should('have.attr', 'lang', language);
      cy.get('#kontakt').should('be.visible').and('contain', company);
      // The six reasons, and the choice that nothing is chosen.
      cy.get('[data-testid="contact-reason"] option').should('have.length', 7).and('contain', tip);
    }
    cy.get('[role="alert"]').should('not.exist');

    cy.get('[data-testid="contact-privacy-policy"]').click();
    cy.location('pathname').should('eq', '/integritetspolicy');
    cy.go('back');
    cy.get('[data-testid="contact-write"]').click();
    cy.location('pathname').should('eq', '/skribenter');
  });

  it('sends a message with the keyboard alone, and confirms it (US-1013 FR2.1, NFR3)', () => {
    cy.intercept('POST', '**/functions/v1/contact', { body: { outcome: 'received' } }).as(
      'contact',
    );
    cy.visit('/om-torgny#kontakt');
    cy.focused().should('have.attr', 'id', 'kontakt');
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.attr', 'data-testid', 'contact-write');
    cy.press(Cypress.Keyboard.Keys.TAB);
    // Cypress cannot open a native list with a key.
    cy.focused().should('have.attr', 'data-testid', 'contact-reason').select('tip');
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.attr', 'data-testid', 'contact-message').type('Hej!{enter}Ett tips.');
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.attr', 'data-testid', 'contact-name');
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.attr', 'data-testid', 'contact-email').type('anna@example.se');
    // Past the hidden field, which the keyboard never reaches.
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.attr', 'data-testid', 'contact-privacy-policy');
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.attr', 'data-testid', 'contact-submit').type('{enter}');

    cy.wait('@contact').its('request.body').should('deep.include', {
      action: 'send',
      reason: 'tip',
      message: 'Hej!\nEtt tips.',
      name: null,
      email: 'anna@example.se',
      language: 'sv',
      website: '',
    });
    cy.focused()
      .should('have.attr', 'data-testid', 'contact-done')
      .and('have.attr', 'role', 'status')
      .and('have.text', 'Tack! Vi har fått ditt meddelande.')
      .and('be.visible');
    cy.get('[data-testid="contact-form"]').should('not.exist');
    cy.checkSeriousA11y();
  });

  it('keeps the message and shows the address when it was not saved (US-1013 FR2.3)', () => {
    cy.intercept('POST', '**/functions/v1/contact', {
      statusCode: 500,
      body: { error: 'internal' },
    }).as('contact');
    cy.visit('/om-torgny');
    cy.get('[data-testid="contact-reason"]').select('complaint');
    cy.get('[data-testid="contact-message"]').type('Hej!');
    cy.get('[data-testid="contact-submit"]').click();
    cy.wait('@contact');
    cy.get('[data-testid="contact-error"]')
      .should('be.visible')
      .and('have.attr', 'role', 'alert')
      .and('contain', 'mejla torgny-magasin@auctum.se.');
    cy.get('[data-testid="contact-reason"]').should('have.value', 'complaint');
    cy.get('[data-testid="contact-message"]').should('have.value', 'Hej!');
  });

  // Each holds both before and after the product owner has approved the line.
  it('leads to the editorial line only when that is approved (US-0711 FR1.1, FR1.4)', () => {
    cy.visit('/om-torgny');
    cy.get('h1').should('contain', 'Om Torgny');
    if (EDITORIAL_LINE.approvedOn) {
      cy.get('[data-testid="about-editorial-line-link"]').click();
      cy.location('pathname').should('eq', LINE);
      cy.get('h1').should('have.text', EDITORIAL_LINE.texts.sv.title);
      cy.get('[data-testid="header-language-switch-en"]').click();
      cy.get('h1').should('have.text', EDITORIAL_LINE.texts.en.title);
    } else {
      cy.get('[data-testid="about-editorial-line-link"]').should('not.exist');
      cy.visit(LINE);
      cy.get('[data-testid="not-found"]').should('be.visible');
    }
  });

  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    it(`passes axe at ${width} px in both languages (NFR1, US-1007 NFR2)`, () => {
      cy.viewport(width, height);
      cy.visit('/om-torgny');
      for (const language of ['en', 'sv']) {
        cy.get(`[data-testid="header-language-switch-${language}"]`).click();
        cy.get('html').should('have.attr', 'lang', language);
        cy.get('[data-testid="about-contact"]').should('exist');
        cy.checkSeriousA11y();
      }
      // The form with its errors shown (US-1013 NFR3).
      cy.get('[data-testid="contact-submit"]').click();
      cy.focused().should('have.attr', 'data-testid', 'contact-reason');
      cy.checkSeriousA11y();
    });
  }

  for (const [width, height] of [
    [320, 640],
    [834, 1112],
    [1280, 800],
    [1920, 1080],
  ] as const) {
    it(`has no horizontal scroll at ${width} px in both languages (NFR2)`, () => {
      cy.viewport(width, height);
      cy.visit('/om-torgny');
      // With the longest help text and an error, which stay when the language is changed.
      cy.get('[data-testid="contact-reason"]').select('error');
      cy.get('[data-testid="contact-submit"]').click();
      for (const language of ['sv', 'en']) {
        cy.get(`[data-testid="header-language-switch-${language}"]`).click();
        cy.get('html').should('have.attr', 'lang', language);
        cy.get('[data-testid="contact-message"]').should('have.attr', 'aria-invalid', 'true');
        cy.assertNoHorizontalScroll();
      }
    });

    it(`shows ${LINE} at ${width} px, accessible in both languages (US-0711 NFR5)`, () => {
      cy.viewport(width, height);
      cy.visit(LINE);
      for (const language of ['en', 'sv']) {
        cy.get(`[data-testid="header-language-switch-${language}"]`).click();
        cy.get('html').should('have.attr', 'lang', language);
        cy.get('h1').should('be.visible');
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
      }
    });
  }
});
