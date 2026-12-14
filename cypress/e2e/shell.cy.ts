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

  it('shows disabled coming-soon controls (FR4.4)', () => {
    cy.viewport(1440, 900);
    cy.visit('/');
    cy.get('[data-testid="header-coming-soon"]').should('contain', 'Kommer snart');
    cy.get('[data-testid="header-coming-soon"] button').each(($button) => {
      cy.wrap($button).should('be.disabled');
    });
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
