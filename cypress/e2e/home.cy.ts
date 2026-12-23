// Homepage (FR6) end to end against the stubbed `articles` function.
import { SITE, SITE_WITH_TRANSLATION, TRANSLATION } from '../fixtures/site.ts';

const EMPTY_SITE= { contributors: [], articles: [], ads: [] };

describe('Homepage', () => {
  it('fills every module with the newest item of its format (FR6.1, FR6.2)', () => {
    cy.stubArticlesApi();
    cy.visit('/');

    cy.get('h1').should('have.length', 1).and('contain', 'Europas energipolitik kräver nya prioriteringar');
    cy.get('[data-testid="lead-story"]').should('have.attr', 'href', '/articles/europas-energipolitik-kraver-nya-prioriteringar');
    cy.get('[data-testid="editorial-card"]')
      .should('contain', 'Europas frihet kräver gemensamt ansvar')
      .and('have.attr', 'href', '/articles/europas-frihet-kraver-gemensamt-ansvar');
    cy.get('[data-testid="big-question-card"]').should('contain', 'Bör EU få ett större ansvar');
    cy.get('[data-testid="opposing-first"]').should('contain', 'Ja, EU måste ta större ansvar');
    cy.get('[data-testid="opposing-second"]').should('contain', 'Nej, försvaret bör vara nationellt');
    cy.get('[data-testid="notice-card"]').should('contain', 'Riksdagen säger ja');
    cy.get('[data-testid="eu-monitor-card"]').should('contain', 'Nya regler för AI');
    cy.get('[data-testid="contributor-card"]').should('contain', 'Bart Ketling').and('contain', '11 artiklar');
    cy.get('[data-testid="ad-card"]').should('contain', 'Annons').and('contain', 'Nordic Energy Group');

    cy.get('[data-testid="lead-story"]').click();
    cy.location('pathname').should('eq', '/articles/europas-energipolitik-kraver-nya-prioriteringar');
  });

  it('labels content with orange blocks and black text, never orange text (FR1.3)', () => {
    cy.stubArticlesApi();
    cy.visit('/');
    cy.get('[data-testid="lead-story"] [data-testid="content-label"]')
      .should('have.css', 'background-color', 'rgb(255, 130, 0)')
      .and('have.css', 'color', 'rgb(17, 17, 17)');
  });

  for (const origin of ['external_analysis', 'sponsored'] as const) {
    it(`cuts off no text on cards that carry the ${origin} origin (FR1.2)`, () => {
      const standfirst = 'Beslutet väntas påverka kommuner, företag och hushåll i hela landet under lång tid. '.repeat(3);
      // An external analysis is never the lead story by itself (US-0704 FR5.6), so one article stays Torgny's own.
      const isLead = (slug: string) => origin === 'external_analysis' && slug === 'europas-energipolitik-kraver-nya-prioriteringar';
      cy.stubArticlesApi({
        site: {
          ...SITE,
          articles: SITE.articles.map((article) => ({ ...article, origin: isLead(article.slug) ? article.origin : origin, standfirst })),
        },
      });
      for (const [width, height] of [
        [390, 844],
        [834, 1112],
        [1280, 800],
        [1440, 900],
      ] as const) {
        cy.viewport(width, height);
        cy.visit('/');
        for (const language of ['sv', 'en']) {
          cy.get(`[data-testid="header-language-switch-${language}"]`).click();
          cy.get('html').should('have.attr', 'lang', language);
          for (const card of ['lead-story', 'big-question-card', 'opposing-views-card', 'notice-card', 'eu-monitor-card']) {
            cy.get(`[data-testid="${card}"]`).then(($card) => {
              const cardBox = $card[0]!.getBoundingClientRect();
              const images = $card.find('img').toArray().filter((image) => image.getClientRects().length > 0);
              const tallest = Math.max(...images.map((image) => image.getBoundingClientRect().height));
              expect(tallest, `${width}px ${card} image height`).to.be.at.least(80);
              $card.find('[data-testid="origin-label"], h1, h2, h3, strong, p, span[lang], time').each((_, element) => {
                if (element.getClientRects().length === 0) return;
                const box = element.getBoundingClientRect();
                const text = `${width}px ${language} ${card}: "${element.textContent?.slice(0, 30)}"`;
                expect(box.bottom, `${text} bottom`).to.be.at.most(cardBox.bottom + 0.5);
                expect(box.right, `${text} right`).to.be.at.most(cardBox.right + 0.5);
                if (element.tagName !== 'P') return;
                // A squeezed paragraph would be cut through the middle of a line.
                const lines = box.height / parseFloat(getComputedStyle(element).lineHeight);
                expect(Math.abs(lines - Math.round(lines)), `${text} whole lines (${lines})`).to.be.lessThan(0.05);
              });
            });
          }
        }
      }
    });
  }

  it('opens in the browser’s language and shows each article once, in the reader’s (US-0104 FR1, FR2, FR3)', () => {
    const swedish = '/articles/europas-energipolitik-kraver-nya-prioriteringar';
    const english = `/articles/${TRANSLATION.slug}`;
    const inEnglish = {
      onBeforeLoad: (win: Cypress.AUTWindow) => {
        Object.defineProperty(win.navigator, 'languages', { configurable: true, value: ['en-GB', 'en'] });
      },
    };
    cy.stubArticlesApi({ site: SITE_WITH_TRANSLATION });
    cy.visit('/', inEnglish);
    cy.get('html').should('have.attr', 'lang', 'en');
    cy.get('[data-testid="lead-story"]').should('have.attr', 'href', english);
    cy.get('[data-testid="lead-story"] [data-testid="language-label"]').should('not.exist');
    // Only in Swedish, so still there, and marked.
    cy.get('[data-testid="notice-card"] [data-testid="language-label"]').should('have.text', 'Swedish');
    cy.get('[data-testid="contributor-card"]').should('contain', '11 articles');

    // One of the pair in a list, and the other one after a switch, without a reload.
    cy.visit('/analys', inEnglish);
    cy.get(`[data-testid="article-list"] a[href="${english}"]`).should('exist');
    cy.get(`[data-testid="article-list"] a[href="${swedish}"]`).should('not.exist');
    cy.get('[data-testid="header-language-switch-sv"]').click();
    cy.get(`[data-testid="article-list"] a[href="${swedish}"]`).should('exist');
    cy.get(`[data-testid="article-list"] a[href="${english}"]`).should('not.exist');

    // The choice is kept, and a shared address opens its own version.
    cy.visit(english, inEnglish);
    cy.get('html').should('have.attr', 'lang', 'sv');
    cy.get('h1').should('contain', TRANSLATION.headline);
    cy.location('pathname').should('eq', english);
  });

  for (const [width, height] of [
    [320, 640],
    [834, 1112],
    [1280, 800],
    [1920, 1080],
  ] as const) {
    it(`fits and is accessible with languages marked at ${width} px (US-0104 NFR3)`, () => {
      cy.viewport(width, height);
      cy.stubArticlesApi({ site: SITE_WITH_TRANSLATION });
      cy.visit('/');
      cy.get('[data-testid="header-language-switch-en"]').click();
      cy.get('[data-testid="language-label"]').should('be.visible');
      cy.assertNoHorizontalScroll();
      cy.checkSeriousA11y();
    });
  }

  it('shows a message when nothing is published', () => {
    cy.stubArticlesApi({ site: EMPTY_SITE });
    cy.visit('/');
    cy.contains('Inga publicerade artiklar ännu.').should('be.visible');
    cy.get('h1').should('have.length', 1);
  });

  it('offers a retry when the function fails (NFR7)', () => {
    cy.stubArticlesApi({ failing: ['home'] });
    cy.visit('/');
    cy.get('[role="alert"]').should('contain', 'Startsidan kunde inte hämtas.');
    cy.stubArticlesApi();
    cy.get('[data-testid="retry-button"]').click();
    cy.get('[data-testid="lead-story"]').should('be.visible');
  });

  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    it(`passes axe at ${width} px (NFR1)`, () => {
      cy.viewport(width, height);
      cy.stubArticlesApi();
      cy.visit('/');
      cy.get('[data-testid="lead-story"]').should('be.visible');
      cy.checkSeriousA11y();
    });
  }

  for (const [width, height] of [
    [320, 640],
    [834, 1112],
    [1920, 1080],
  ] as const) {
    it(`has no horizontal scroll at ${width} px (NFR2)`, () => {
      cy.viewport(width, height);
      cy.stubArticlesApi();
      cy.visit('/');
      cy.get('[data-testid="lead-story"]').should('be.visible');
      cy.assertNoHorizontalScroll();
    });
  }
});
