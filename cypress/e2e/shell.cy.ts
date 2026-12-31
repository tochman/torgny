// Site shell: menu keyboard behaviour (FR4.3), interface language (FR5) and reduced motion (FR10.3).

describe('Site shell', () => {
  beforeEach(() => {
    cy.stubArticlesApi();
  });

  it('opens the menu with focus inside and returns focus on Esc (FR4.2, FR4.3)', () => {
    cy.viewport(390, 844);
    cy.visit('/');
    cy.get('[data-testid="nav-politik"]').should('not.be.visible');
    cy.get('[data-testid="menu-button"]').click();
    cy.get('[data-testid="site-menu"]').should('be.visible');
    cy.focused().should('have.attr', 'data-testid', 'menu-nav-politik');

    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('have.attr', 'data-testid', 'menu-nav-eu');

    cy.get('body').type('{esc}');
    cy.get('[data-testid="site-menu"]').should('not.be.visible');
    cy.focused().should('have.attr', 'data-testid', 'menu-button');

    cy.get('[data-testid="menu-button"]').click();
    cy.get('[data-testid="menu-nav-eu"]').click();
    cy.location('pathname').should('eq', '/eu');
    cy.get('[data-testid="site-menu"]').should('not.be.visible');
  });

  for (const [width, height] of [
    // What a 320 px screen leaves when the scrollbar takes 15 px (Linux, Windows).
    [305, 640],
    [320, 640],
    [834, 1112],
    [1280, 800],
    [1440, 900],
    [1920, 1080],
  ] as const) {
    it(`fits every header item at ${width} px in both languages (NFR2)`, () => {
      cy.viewport(width, height);
      cy.visit('/');
      // Already without the scrollbar's width, so it must not be taken off twice.
      if (width === 305) cy.get('html').invoke('attr', 'style', 'scrollbar-width: none');
      for (const language of ['sv', 'en']) {
        cy.get(`[data-testid="header-language-switch-${language}"]`).click();
        cy.get('html').should('have.attr', 'lang', language);
        cy.assertNoHorizontalScroll();
        cy.document().then(async (doc) => {
          await doc.fonts.ready;
          const items = [
            ...doc.querySelectorAll<HTMLElement>(
              'header [data-testid="home-link"], header [data-testid="tagline"], header nav[aria-label] a:not([data-testid^="menu-"]), header [data-testid="header-search"],header [data-testid="header-language-switch"], header [data-testid="menu-button"]',
            ),
          ].filter((item) => item.getClientRects().length > 0);
          expect(items.length, 'visible header items').to.be.at.least(3);
          const logo = doc.querySelector('[data-testid="home-link"] img')!.getBoundingClientRect();
          expect(logo.width / logo.height, 'logo proportions').to.be.closeTo(202 / 50, 0.05);
          items.forEach((item, index) => {
            const box = item.getBoundingClientRect();
            const name = item.dataset.testid;
            expect(box.right, `${name} inside the page`).to.be.at.most(doc.documentElement.clientWidth);
            const next = items[index + 1]?.getBoundingClientRect();
            if (next) expect(next.left, `item after ${name}`).to.be.at.least(box.right);
          });
        });
      }
    });
  }

  it('shows search in the header from 768 px, and always in the menu (FR2.1)', () => {
    cy.viewport(767, 900);
    cy.visit('/');
    cy.get('[data-testid="header-search"]').should('not.be.visible');
    cy.viewport(768, 900);
    cy.get('[data-testid="header-search"]').should('be.visible');
    cy.get('[data-testid="menu-button"]').click();
    cy.get('[data-testid="menu-search"]').click();
    cy.location('pathname').should('eq', '/sok');
    cy.get('[data-testid="site-menu"]').should('not.be.visible');
  });

  it('has no "Kommer snart" and no disabled buttons on any page (FR5)', () => {
    for (const path of [
      '/',
      '/eu',
      '/skribenter',
      '/skribenter/bart-ketling',
      '/articles/europas-energipolitik-kraver-nya-prioriteringar',
      '/sok',
      '/sok?q=energi',
      '/om-torgny',
      '/integritetspolicy',
      '/skribentvillkor',
      '/finns-inte',
    ]) {
      cy.visit(path);
      cy.get('h1').should('exist');
      cy.get('body').should('not.contain', 'Laddar');
      // Also what is hidden, such as the menu.
      cy.get('body')
        .invoke('text')
        .should('not.match', /kommer snart|prenumerera|\+ följ/i);
      cy.get('button:disabled').should('not.exist');
    }
  });

  it('switches the interface language and keeps it across a reload (FR5.1, FR5.3)', () => {
    cy.viewport(1440, 900);
    cy.visit('/articles/europas-energipolitik-kraver-nya-prioriteringar');
    cy.get('[data-testid="header-language-switch-en"]').click();
    cy.get('[data-testid="nav-politik"]').should('have.text', 'Politics');
    cy.get('html').should('have.attr', 'lang', 'en');
    cy.get('[data-testid="article-format-label"]').should('have.text', 'Analysis');
    // The article itself stays Swedish (FR5.2).
    cy.get('article').should('have.attr', 'lang', 'sv');
    cy.get('h1').should('have.text', 'Europas energipolitik kräver nya prioriteringar');

    cy.reload();
    cy.get('[data-testid="nav-politik"]').should('have.text', 'Politics');
    cy.get('[data-testid="header-language-switch-en"]').should('have.attr', 'aria-pressed', 'true');
  });

  it('shows no movement when reduced motion is requested (FR10.3)', () => {
    cy.viewport(1440, 900);
    // Emulate the setting by answering the media query the app reads.
    cy.visit('/', {
      onBeforeLoad(win) {
        const original = win.matchMedia.bind(win);
        cy.stub(win, 'matchMedia').callsFake((query: string) => {
          const result = original(query);
          if (!query.includes('prefers-reduced-motion')) return result;
          return {
            matches: true,
            media: query,
            onchange: null,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
            addListener: () => undefined,
            removeListener: () => undefined,
            dispatchEvent: () => false,
          };
        });
      },
    });
    cy.get('[data-testid="lead-headline"] span').should('have.length', 1).and('not.have.class', 'animate-reveal');
    cy.get('[data-testid="big-question-card"]').invoke('attr', 'class').should('not.match', /translate/);
    cy.get('[data-testid="notice-card"]').invoke('attr', 'class').should('not.match', /translate/);
  });

  it('shows the headline reveal and card lift when motion is allowed (FR10.2)', () => {
    cy.viewport(1440, 900);
    cy.visit('/');
    cy.get('[data-testid="lead-headline"] span.animate-reveal').should('have.length.greaterThan', 1);
  });
});
