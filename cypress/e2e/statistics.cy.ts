// The question about statistics and what is measured after a yes (US-1014), with a stand-in for Google's script
// (cypress/support/e2e.ts). What would be sent is read in Google's queue, window.dataLayer.
import { QUESTION_VERSION, STATISTICS_STORAGE_KEY } from '../../src/lib/statisticsChoice.ts';

const LEAD = '/articles/europas-energipolitik-kraver-nya-prioriteringar';
const EU = '/eu EU – Torgny';
const SEARCH = '/sok Sök – Torgny';
const HOME = '/ Torgny – politik, idéer och debatt';
const ARTICLE = `${LEAD} Europas energipolitik kräver nya prioriteringar – Torgny`;
const { SPACE, TAB, ESC } = Cypress.Keyboard.Keys;
const WIDTHS = [
  [320, 640],
  [834, 1112],
  [1280, 800],
  [1920, 1080],
] as const;

type Win = Cypress.AUTWindow & { dataLayer?: ArrayLike<unknown>[] };

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);

/** As somebody who has answered earlier. */
const visitWith = (answer: 'yes' | 'no', path: string) =>
  cy.visit(path, {
    onBeforeLoad: (win) =>
      win.localStorage.setItem(
        STATISTICS_STORAGE_KEY,
        JSON.stringify({ answer, date: new Date().toISOString(), version: QUESTION_VERSION }),
      ),
  });

const queue = (win: Cypress.AUTWindow) =>
  ((win as Win).dataLayer ?? []).map((entry) => Array.from(entry));

/** The events so far: a page with its path and title, a link with its domain. */
const sent = (win: Cypress.AUTWindow) =>
  queue(win)
    .filter(([command]) => command === 'event')
    .map(([, name, fields]) => {
      const { page_location, page_title, link_domain } = (fields ?? {}) as Record<string, string>;
      if (page_location) return `${new URL(page_location).pathname} ${page_title}`;
      return [name, link_domain].filter(Boolean).join(' ');
    });

const hasSent = (...expected: string[]) =>
  cy.window().should((win) => expect(sent(win)).to.deep.equal(expected));

/** The cards fade in, also after a change of language, and have too low a contrast meanwhile. */
const cardsAreShown = () =>
  get('article-list').find('.animate-fade-in').should('have.css', 'opacity', '1');

/** To another address without a reload, as with the browser's own buttons. */
const moveTo = (path: string) =>
  cy.window().then((win) => {
    win.history.pushState(null, '', path);
    win.dispatchEvent(new win.PopStateEvent('popstate'));
  });

const isSilenced = (expected: boolean) =>
  cy
    .window()
    .should((win) =>
      expect((win as unknown as Record<string, unknown>)['ga-disable-G-TEST']).to.eq(expected),
    );

/** At least the top of what has focus is above the question (WCAG 2.4.11). */
function expectFocusInView(doc: Document) {
  const strip = doc.querySelector('[data-testid="statistics-question"]');
  const focused = doc.activeElement;
  if (!strip || !focused || focused === doc.body || strip.contains(focused)) return;
  const name = focused.getAttribute('data-testid') ?? focused.textContent;
  expect(focused.getBoundingClientRect().top, `${name} is not hidden`).to.be.lessThan(
    strip.getBoundingClientRect().top,
  );
}

describe('Statistics', () => {
  beforeEach(() => {
    cy.stubArticlesApi();
  });

  it('is answered, opened again and changed with the keyboard alone (FR1, FR2, NFR3)', () => {
    cy.visit('/eu');
    get('statistics-question').should('be.visible');
    get('statistics-status').should('have.text', 'Får vi räkna ditt besök?');
    cy.focused().should('not.exist');
    // Right after the skip link.
    cy.press(TAB);
    cy.focused().should('have.attr', 'data-testid', 'skip-link');
    cy.press(TAB);
    cy.focused().should('have.attr', 'data-testid', 'statistics-privacy-link');
    cy.press(TAB);
    cy.focused().should('have.attr', 'data-testid', 'statistics-no');
    // The page has not moved because the question's own buttons got focus.
    cy.window().its('scrollY').should('eq', 0);
    cy.press(TAB);
    cy.get('@googleScript.all').should('have.length', 0);
    cy.press(SPACE);
    get('statistics-question').should('not.exist');
    get('statistics-status').should('have.text', 'Ditt besök räknas.');
    cy.focused().should('have.attr', 'id', 'main');
    cy.wait('@googleScript').its('request.url').should('contain', 'id=G-TEST');
    hasSent(EU);

    cy.reload();
    get('section-page-eu').should('be.visible');
    get('statistics-question').should('not.exist');
    get('footer-statistics').focus();
    cy.press(SPACE);
    cy.focused().should('have.text', 'Får vi räkna ditt besök?');
    get('statistics-yes').should('have.attr', 'aria-pressed', 'true');
    cy.press(ESC);
    get('statistics-question').should('not.exist');
    cy.focused().should('have.attr', 'data-testid', 'footer-statistics');

    cy.setCookie('_ga', 'GA1.1.1.1');
    cy.setCookie('_ga_TEST', 'GS2.1');
    cy.press(SPACE);
    get('statistics-question').should('contain', 'Du sa ja den');
    cy.press(TAB);
    cy.press(TAB);
    cy.focused().should('have.attr', 'data-testid', 'statistics-no');
    cy.press(SPACE);
    get('statistics-question').should('not.exist');
    get('statistics-status').should('have.text', 'Ditt besök räknas inte.');
    cy.focused().should('have.attr', 'data-testid', 'footer-statistics');
    isSilenced(true);
    cy.getCookies().should('deep.equal', []);
  });

  it('measures nothing, and lets everything be read, without an answer and after a no (FR1.3, FR4.1)', () => {
    cy.visit('/eu');
    get('statistics-question').should('be.visible');
    cy.get('[data-testid="article-list"] a').first().click();
    get('article').should('be.visible');
    get('statistics-question').should('be.visible');
    get('statistics-no').click();
    get('statistics-question').should('not.exist');
    get('home-link').click();
    get('lead-story').should('be.visible');
    cy.window().should((win) => expect(queue(win)).to.deep.equal([]));
    cy.getCookies().should('deep.equal', []);
    cy.get('@googleScript.all').should('have.length', 0);
    cy.get('@googleEvents.all').should('have.length', 0);
  });

  it('counts each page once with its own title, the end of a text and links to other sites, and no search words (FR3, FR4.2)', () => {
    visitWith('yes', '/sok?q=energi');
    get('search-count').should('contain', 'energi');
    get('format-chip-column').click();
    get('search-count').should('contain', '1 artikel');
    get('header-language-switch-en').click();
    get('header-language-switch-sv').click();
    hasSent(SEARCH);

    get('home-link').click();
    get('lead-story').should('be.visible');
    hasSent(SEARCH, HOME);
    cy.get('a[href^="https://example.org/"]')
      .first()
      .then(([link]) => link!.addEventListener('click', (event) => event.preventDefault()));
    cy.get('a[href^="https://example.org/"]').first().click();

    moveTo(LEAD);
    get('article').should('be.visible');
    hasSent(SEARCH, HOME, 'outbound_click example.org', ARTICLE);
    get('text-end').scrollIntoView();
    hasSent(SEARCH, HOME, 'outbound_click example.org', ARTICLE, 'read_to_end');
    get('article-headline').scrollIntoView();
    get('text-end').scrollIntoView();

    moveTo('/finns-inte?namn=Anna');
    get('not-found').should('be.visible');
    hasSent(SEARCH, HOME, 'outbound_click example.org', ARTICLE, 'read_to_end');
    cy.window().then((win) =>
      expect(JSON.stringify(queue(win))).not.to.match(/energi&|q=|[?#]|namn|finns-inte|nordic/),
    );
  });

  it('is never in the tool, also when somebody goes there and back without a reload (FR1.4, FR4.3)', () => {
    cy.visit('/redaktion');
    get('sign-in-form').should('be.visible');
    get('statistics-question').should('not.exist');
    get('statistics-status').should('not.exist');

    visitWith('yes', '/eu');
    get('section-page-eu').should('be.visible');
    hasSent(EU);
    isSilenced(false);
    moveTo('/redaktion');
    get('sign-in-form').should('be.visible');
    isSilenced(true);
    hasSent(EU);
    cy.go('back');
    get('section-page-eu').should('be.visible');
    isSilenced(false);
    hasSent(EU, EU);
  });

  it('shows every page as before when Google is blocked (NFR2)', () => {
    cy.intercept({ hostname: 'www.googletagmanager.com' }, { forceNetworkError: true }).as(
      'blocked',
    );
    visitWith('yes', '/eu');
    cy.wait('@blocked');
    cy.get('[data-testid="article-list"] a').first().click();
    get('article').should('be.visible');
    get('home-link').click();
    get('lead-story').should('be.visible');
    cy.get('[role="alert"]').should('not.exist');
  });

  for (const [width, height] of WIDTHS) {
    it(`fits, is accessible and hides nothing that has focus at ${width} px in both languages (NFR3, NFR4)`, () => {
      cy.viewport(width, height);
      cy.visit('/eu');
      for (const language of ['sv', 'en']) {
        get(`header-language-switch-${language}`).click();
        cy.get('html').should('have.attr', 'lang', language);
        cardsAreShown();
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
        get('statistics-question').then(([strip]) => {
          const { bottom, height: high } = strip!.getBoundingClientRect();
          expect(bottom, 'at the bottom of the window').to.be.closeTo(height, 1);
          expect(high).to.be.at.most(height / 2);
          const [no, yes] = ['no', 'yes'].map((option) =>
            strip!.querySelector(`[data-testid="statistics-${option}"]`)!.getBoundingClientRect(),
          );
          expect(no!.height).to.be.at.least(44);
          expect([yes!.width, yes!.height, yes!.top]).to.deep.equal([
            no!.width,
            no!.height,
            no!.top,
          ]);
        });
        cy.window().invoke('scrollTo', 0, 0);
        cy.screenshot(`statistics-${width}-${language}`, { capture: 'viewport' });
      }

      cy.document().then((doc) => {
        const stops = [
          ...doc.querySelectorAll<HTMLElement>(
            'main a[href], main button, main select, footer a, footer button',
          ),
        ].filter((element) => element.checkVisibility());
        expect(stops.length).to.be.greaterThan(10);
        for (const stop of stops) {
          stop.focus();
          expectFocusInView(doc);
        }
      });

      // At the end of the page it lies below the footer.
      cy.scrollTo('bottom');
      cy.document().should((doc) => {
        const strip = doc.querySelector('[data-testid="statistics-question"]')!;
        const footer = doc.querySelector('footer')!;
        expect(footer.getBoundingClientRect().bottom).to.be.closeTo(
          strip.getBoundingClientRect().top,
          1,
        );
      });
      get('footer-statistics').should('be.visible');
      get('statistics-no').click();
      get('footer-statistics').click();
      get('statistics-close').should('be.visible');
      cy.assertNoHorizontalScroll();
      cy.checkSeriousA11y();
      cy.screenshot(`statistics-${width}-reopened`, { capture: 'viewport' });
    });
  }

  it('hides nothing that has focus when the page is gone through with Tab (NFR3)', () => {
    cy.viewport(390, 640);
    cy.visit('/eu');
    get('article-list').should('be.visible');
    get('statistics-question').should('be.visible');
    for (let press = 0; press < 20; press += 1) {
      cy.press(TAB);
      cy.document().then(expectFocusInView);
    }
    cy.document().then((doc) => {
      expect(
        doc.querySelector('main')!.contains(doc.activeElement),
        'has come into the page',
      ).to.eq(true);
    });
  });

  it('keeps the buttons in view, and lets the text scroll, in a very low window (NFR3)', () => {
    // As 1280 x 1024 enlarged to 400 percent.
    cy.viewport(320, 256);
    cy.visit('/eu');
    get('statistics-question').then(([strip]) => {
      expect(strip!.getBoundingClientRect().height).to.be.at.most(128);
    });
    get('statistics-text').should(([text]) => {
      expect(text!.clientHeight, 'room for a line').to.be.at.least(24);
      expect(text!.scrollHeight).to.be.greaterThan(text!.clientHeight);
    });
    for (const option of ['statistics-no', 'statistics-yes']) {
      get(option).then(([button]) => {
        const { top, bottom } = button!.getBoundingClientRect();
        expect(top).to.be.at.least(128);
        expect(bottom).to.be.at.most(256);
      });
    }
    cardsAreShown();
    cy.checkSeriousA11y();
    cy.screenshot('statistics-low-window', { capture: 'viewport' });
    // The end of the text comes into view when its link gets focus.
    get('statistics-privacy-link').focus();
    get('statistics-privacy-link').should(([link]) => {
      const text = link!.closest('[data-testid="statistics-text"]')!.getBoundingClientRect();
      const { top, bottom } = link!.getBoundingClientRect();
      expect(bottom).to.be.greaterThan(text.top);
      expect(top).to.be.lessThan(text.bottom);
    });
  });
});
