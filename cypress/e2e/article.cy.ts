// Article page (FR7) end to end against the stubbed `articles` function.
import { EDITORIAL_LINE } from '../../supabase/functions/_shared/editorialLine.ts';
import {
  AI_PIECE,
  ENGLISH_ANALYSIS,
  SITE_WITH_AI_PIECE,
  SITE_WITH_BOTH_LANGUAGES,
  SITE_WITH_CORRECTION,
  SITE_WITH_DATES,
  SITE_WITH_TRANSLATION,
  TRANSLATION,
} from '../fixtures/site.ts';

const LEAD = 'europas-energipolitik-kraver-nya-prioriteringar';
const EXTERNAL = 'ledamoter-fragar-om-varmen';
const EN_SLUG = 'liberal-democracy-needs-better-arguments';

/** Related content is loaded when the reader nears the end of the article (NFR3). */
function readToTheEnd() {
  // The last thing before what is loaded near the end. Cypress shows the page in a frame, where the margin of
  // useNearScreen has no effect.
  cy.get('[data-testid="report-error"]').scrollIntoView();
}

describe('Article page', () => {
  beforeEach(() => {
    cy.stubArticlesApi();
  });

  it('shows hero, byline, reading column and author box (FR7.1–FR7.4)', () => {
    cy.visit(`/articles/${LEAD}`);

    cy.get('h1').should('have.length', 1).and('have.text', 'Europas energipolitik kräver nya prioriteringar');
    cy.get('[data-testid="article-format-label"]').should('have.text', 'Analys');
    cy.get('[data-testid="article-kicker"]').should('contain', 'Europa · Energi');
    cy.get('[data-testid="article-lead-image"]').should('contain', 'Foto: Erik Wilde / CC BY-SA 2.0');
    cy.get('[data-testid="article-contributor-link"]').should('have.attr', 'href', '/skribenter/bart-ketling');
    cy.get('[data-testid="article-date"]').should('have.attr', 'datetime', '2026-12-01T07:00:00Z').and('contain', '1 december 2026');
    cy.get('[data-testid="article-reading-time"]').should('contain', 'min läsning');
    cy.get('[data-testid="article-body"] h2').should('have.text', 'Tre mål som måste mötas');
    cy.get('[data-testid="pull-quote"]').should('contain', 'Den billigaste energin');
    cy.get('[data-testid="article-figure"] figcaption').should('contain', 'Foto: Erik Wilde');
    cy.get('[data-testid="article-body"]').should('have.css', 'font-family').and('match', /Source Serif 4/);
    cy.get('[data-testid="author-box"]').should('contain', 'Om skribenten').and('contain', 'Alla 11 artiklar');

    cy.get('html').should('have.attr', 'lang', 'sv');
    cy.title().should('eq', 'Europas energipolitik kräver nya prioriteringar – Torgny');
    cy.get('link[rel="canonical"]').should('have.attr', 'href', `http://localhost:4173/articles/${LEAD}`);
    cy.get('meta[property="og:locale"]').should('have.attr', 'content', 'sv_SE');
  });

  it('links the two sides of an opposing pair (FR2.5)', () => {
    cy.visit('/articles/ja-eu-maste-ta-storre-ansvar');
    cy.get('[data-testid="article-pair-link"]').should('contain', 'Nej, försvaret bör vara nationellt').click();
    cy.location('pathname').should('eq', '/articles/nej-forsvaret-bor-vara-nationellt');
    cy.get('[data-testid="article-pair-link"]').should('contain', 'Ja, EU måste ta större ansvar');
  });

  it('leads on to related articles and contributors, starting at the top (FR1)', () => {
    cy.visit(`/articles/${LEAD}`);
    readToTheEnd();
    cy.get('[data-testid="related-content"]').within(() => {
      cy.contains('h2', 'Läs vidare');
      // Same topic first, newest first; the third is by the same contributor.
      cy.get('[data-card]').should('have.length', 3);
      cy.get('[data-card]').eq(0).should('contain', 'elnät').and('contain', 'Sponsrat');
      cy.get('[data-card]').eq(1).should('contain', 'Kärnkraften är en europeisk fråga');
      cy.contains('h2', 'Fler som skriver om Energi');
      cy.get('[data-testid="related-contributor"]').should('have.length', 2);
    });
    cy.contains('[data-testid="related-content"] [data-card]', 'Kärnkraften').scrollIntoView().click();
    cy.get('h1').should('have.text', 'Kärnkraften är en europeisk fråga');
    cy.window().its('scrollY').should('eq', 0);

    readToTheEnd();
    cy.contains('[data-testid="related-contributor"]', 'Bart Ketling').click();
    cy.location('pathname').should('eq', '/skribenter/bart-ketling');
    cy.window().its('scrollY').should('eq', 0);
  });

  it('shows the article also when related content fails, and no empty heading (FR1.6)', () => {
    cy.stubArticlesApi({ failing: ['related'] });
    cy.visit(`/articles/${LEAD}`);
    readToTheEnd();
    cy.wait(['@articlesApi', '@articlesApi']);
    cy.get('[data-testid="author-box"]').should('be.visible');
    cy.get('[data-testid="related-content"]').should('not.exist');
    cy.get('[role="alert"]').should('not.exist');
  });

  it('does not load related content while a phone reader is at the top (NFR3)', () => {
    cy.viewport(412, 823);
    cy.visit(`/articles/${LEAD}`);
    cy.get('[data-testid="article-lead-image"] img').should('be.visible');
    cy.window().its('document.readyState').should('eq', 'complete');
    cy.get('@articlesApi.all').should('have.length', 1);
    readToTheEnd();
    cy.get('[data-testid="related-content"]').should('exist');
    cy.get('@articlesApi.all').should('have.length', 2);
  });

  it('leaves out missing optional parts and keeps the article language (FR7.5, FR5.2)', () => {
    cy.visit(`/articles/${EN_SLUG}`);
    cy.get('h1').should('contain', 'Liberal democracy');
    cy.get('article').should('have.attr', 'lang', 'en');
    cy.get('html').should('have.attr', 'lang', 'sv');
    cy.get('[data-testid="article-language"]').should('contain', 'Engelska');
    cy.get('[data-testid="article-standfirst"]').should('not.exist');
    cy.get('[data-testid="article-lead-image"]').should('not.exist');
  });

  it('shows an external analysis with its source, its sources and no contributor (US-0704 FR5, US-0703 FR3)', () => {
    cy.visit(`/articles/${EXTERNAL}`);
    cy.get('[data-testid="analysis-statement"]').should('contain', 'Riksdagsmonitor').and('contain', 'AI');
    cy.get('[data-testid="article-source"]').should('contain', 'Riksdagsmonitor');
    cy.get('[data-testid="article-contributor-link"]').should('not.exist');
    cy.get('[data-testid="author-box"]').should('not.exist');
    cy.get('h1').should('have.length', 1);
    cy.get('[data-testid="article-body"]').should('contain', '<script>window.hacked = true</script>');
    cy.get('[data-testid="article-body"] script').should('not.exist');
    cy.window().should('not.have.property', 'hacked');
    cy.get('[data-testid="source-reference"]').then(($items) => {
      expect([...$items].map((item) => item.dataset.state)).to.deep.equal(['available', 'missing', 'unusable', 'unavailable']);
    });
    cy.get('[data-testid="source-reference-link"]').should('have.length', 1);
    cy.get('[data-testid="analysis-sources"]').should('contain', '0123456789abcdef');
  });

  it('goes between the two languages of an analysis, and has no link when there is one (US-0705)', () => {
    const link = '[data-testid="article-language-version-link"]';
    cy.visit(`/articles/${EXTERNAL}`);
    cy.get('[data-testid="analysis-statement"]').should('be.visible');
    cy.get(link).should('not.exist');

    cy.stubArticlesApi({ site: SITE_WITH_BOTH_LANGUAGES });
    cy.viewport(320, 640);
    cy.visit(`/articles/${EXTERNAL}`);
    cy.get(link).should('contain', 'Samma analys på engelska').and('contain', ENGLISH_ANALYSIS.headline);
    cy.assertNoHorizontalScroll();
    cy.checkSeriousA11y();
    cy.get(link).focus();
    cy.press(Cypress.Keyboard.Keys.ENTER);

    cy.location('pathname').should('eq', `/articles/${ENGLISH_ANALYSIS.slug}`);
    cy.get('article').should('have.attr', 'lang', 'en');
    // Each page shows its own version, and the interface keeps its language.
    cy.get('[data-testid="analysis-sources"]').should('contain', 'fedcba9876543210');
    cy.get(link).should('contain', 'Samma analys på svenska').and('have.attr', 'hreflang', 'sv');
    // The Swedish headline has one very long word, which comes from the source.
    cy.assertNoHorizontalScroll();
    cy.checkSeriousA11y();
    cy.get(link).click();
    cy.location('pathname').should('eq', `/articles/${EXTERNAL}`);
  });

  it('goes between an article and its translation, which says how it was made (US-0103 FR3)', () => {
    const link = '[data-testid="article-translation-link"]';
    const mark = '[data-testid="article-translation-mark"]';
    cy.visit(`/articles/${LEAD}`);
    cy.get('[data-testid="article-headline"]').should('be.visible');
    cy.get(link).should('not.exist');

    cy.stubArticlesApi({ site: SITE_WITH_TRANSLATION });
    cy.visit(`/articles/${LEAD}`);
    cy.get(link).should('contain', 'Read the article in English').and('have.attr', 'hreflang', 'en');
    cy.get(mark).should('not.exist');
    cy.get('head link[rel="alternate"][hreflang="en"]')
      .should('have.attr', 'href', `http://localhost:4173/articles/${TRANSLATION.slug}`);
    cy.get(link).focus();
    cy.press(Cypress.Keyboard.Keys.ENTER);

    cy.location('pathname').should('eq', `/articles/${TRANSLATION.slug}`);
    cy.get('article').should('have.attr', 'lang', 'en');
    // The interface keeps its language, and nothing sends the reader back.
    cy.get(mark).should('have.text', 'Den här artikeln är en maskinöversättning.');
    readToTheEnd();
    cy.get('[data-testid="related-content"]').should('exist').and('not.contain', 'Europas energipolitik kräver');
    cy.get(link).should('contain', 'Läs artikeln på svenska').click();
    cy.location('pathname').should('eq', `/articles/${LEAD}`);
    cy.get('[data-testid="home-link"]').click();
    cy.location('pathname').should('eq', '/');
    cy.get('head link[rel="alternate"][hreflang]').should('not.exist');
  });

  it('goes from the date to the correction, and offers to report an error by e-mail (US-0607 FR1, FR4)', () => {
    cy.stubArticlesApi({ site: SITE_WITH_CORRECTION });
    cy.visit(`/articles/${LEAD}`);
    cy.get('[data-testid="article-date"]').should('have.attr', 'datetime', '2026-12-01T07:00:00Z');
    cy.get('[data-testid="article-corrected"]').should('contain', '3 december 2026').focus();
    cy.press(Cypress.Keyboard.Keys.ENTER);
    cy.get('[data-testid="article-corrections"]')
      .should('be.visible')
      .and('contain', 'Andelen vindkraft är 17 procent')
      .and('contain', 'Siffrorna hade bytt plats.');
    cy.location('hash').should('eq', '#corrections');
    cy.get('[data-testid="report-error-link"]').should('have.attr', 'href').and('match', /^mailto:/);
  });

  it('names the analysis that an own article builds on (US-0703 FR6)', () => {
    cy.visit('/articles/karnkraften-ar-en-europeisk-fraga');
    cy.get('[data-testid="built-on-sources"]').should('contain', 'Ledamöter frågar om värmen').and('contain', 'Riksdagsmonitor');
    cy.get('[data-testid="article-contributor-link"]').should('exist');
    cy.checkSeriousA11y();
  });

  it('says that a piece is Torgny’s opinion and written with the help of AI (US-0711 FR5)', () => {
    cy.stubArticlesApi({ site: SITE_WITH_AI_PIECE });
    cy.visit(`/articles/${AI_PIECE.slug}`);
    cy.get('[data-testid="opinion-statement"]')
      .should('contain', 'Torgnys åsikt')
      .and('contain', 'Skriven med hjälp av AI');
    cy.get('[data-testid="built-on-sources"]').should('contain', 'Artikeln är skriven med hjälp av AI').and('contain', '0123456789abcdef');
    // Holds both before and after the product owner has approved the line.
    if (EDITORIAL_LINE.approvedOn) {
      cy.get('[data-testid="editorial-line-link"]').click();
      cy.get('h1').should('have.text', EDITORIAL_LINE.texts.sv.title);
    } else {
      cy.get('[data-testid="editorial-line-link"]').should('not.exist');
    }
  });

  it('shows the not-found page for unknown and draft slugs (FR7.6)', () => {
    for (const slug of ['finns-inte', 'utkast-som-inte-far-synas']) {
      cy.visit(`/articles/${slug}`);
      cy.get('[data-testid="not-found"]').should('be.visible');
      cy.get('meta[name="robots"]').should('have.attr', 'content', 'noindex');
    }
    cy.get('[data-testid="not-found-home-link"]').click();
    cy.location('pathname').should('eq', '/');
  });

  it('offers a retry when the function fails (NFR7)', () => {
    cy.stubArticlesApi({ failing: ['get'] });
    cy.visit(`/articles/${LEAD}`);
    cy.get('[role="alert"]').should('contain', 'Artikeln kunde inte visas');
  });

  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    it(`passes axe at ${width} px and the skip link moves focus to main (NFR1)`, () => {
      cy.viewport(width, height);
      cy.visit(`/articles/${LEAD}`);
      cy.get('[data-testid="article-headline"]').should('be.visible');
      readToTheEnd();
      cy.get('[data-testid="related-content"]').should('exist');
      cy.checkSeriousA11y();
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.focused().should('have.attr', 'data-testid', 'skip-link').click();
      cy.focused().should('have.attr', 'id', 'main');
    });
  }

  for (const [width, height] of [
    [320, 640],
    [834, 1112],
    [1280, 800],
    [1920, 1080],
  ] as const) {
    it(`has no horizontal scroll at ${width} px (NFR2)`, () => {
      cy.viewport(width, height);
      cy.visit(`/articles/${LEAD}`);
      cy.get('[data-testid="article-headline"]').should('be.visible');
      readToTheEnd();
      cy.get('[data-testid="related-content"]').should('exist');
      cy.assertNoHorizontalScroll();
    });

    it(`shows a piece written with the help of AI at ${width} px, accessible in both languages (US-0711 NFR5)`, () => {
      cy.viewport(width, height);
      cy.stubArticlesApi({ site: SITE_WITH_AI_PIECE });
      cy.visit(`/articles/${AI_PIECE.slug}`);
      for (const language of ['en', 'sv']) {
        cy.get(`[data-testid="header-language-switch-${language}"]`).click();
        cy.get('html').should('have.attr', 'lang', language);
        cy.get('[data-testid="opinion-statement"]').should('be.visible');
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
      }
    });

    it(`shows a translation at ${width} px, accessible in both languages (US-0103 NFR2, NFR3)`, () => {
      cy.viewport(width, height);
      cy.stubArticlesApi({ site: SITE_WITH_TRANSLATION });
      cy.visit(`/articles/${TRANSLATION.slug}`);
      for (const language of ['en', 'sv']) {
        cy.get(`[data-testid="header-language-switch-${language}"]`).click();
        cy.get('html').should('have.attr', 'lang', language);
        cy.get('[data-testid="article-translation-mark"]').should('be.visible').and('have.attr', 'lang', language);
        cy.get('[data-testid="article-translation-link"]').should('be.visible');
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
      }
    });

    it(`shows a correction at ${width} px, accessible in both languages (US-0607 NFR3)`, () => {
      cy.viewport(width, height);
      cy.stubArticlesApi({ site: SITE_WITH_CORRECTION });
      cy.visit(`/articles/${LEAD}`);
      for (const language of ['en', 'sv']) {
        cy.get(`[data-testid="header-language-switch-${language}"]`).click();
        cy.get('html').should('have.attr', 'lang', language);
        cy.get('[data-testid="article-corrected"]').should('be.visible');
        cy.get('[data-testid="article-corrections"]').scrollIntoView().should('be.visible');
        cy.get('[data-testid="report-error"]').scrollIntoView().should('be.visible');
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
      }
    });

    it(`shows when an article was first published, updated and corrected at ${width} px, accessible in both languages (US-0108 NFR2)`, () => {
      cy.viewport(width, height);
      cy.stubArticlesApi({ site: SITE_WITH_DATES });
      cy.visit(`/articles/${LEAD}`);
      const texts = {
        en: ['1 December 2026', 'First published 20 November 2026', 'Updated 8 December 2026', 'Corrected 3 December 2026'],
        sv: ['1 december 2026', 'Först publicerad 20 november 2026', 'Uppdaterad 8 december 2026', 'Rättad 3 december 2026'],
      };
      const testIds = ['article-date', 'article-first-published', 'article-updated', 'article-corrected'];
      for (const language of ['en', 'sv'] as const) {
        cy.get(`[data-testid="header-language-switch-${language}"]`).click();
        cy.get('html').should('have.attr', 'lang', language);
        testIds.forEach((testId, index) => {
          cy.get(`[data-testid="${testId}"]`).scrollIntoView().should('be.visible').and('have.text', texts[language][index]);
        });
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
      }
    });

    it(`shows an external analysis at ${width} px, accessible in both languages (US-0704 NFR3)`, () => {
      cy.viewport(width, height);
      cy.visit(`/articles/${EXTERNAL}`);
      for (const language of ['en', 'sv']) {
        cy.get(`[data-testid="header-language-switch-${language}"]`).click();
        cy.get('html').should('have.attr', 'lang', language);
        cy.get('[data-testid="analysis-sources"]').scrollIntoView().should('be.visible');
        cy.assertNoHorizontalScroll();
        cy.checkSeriousA11y();
      }
    });
  }
});
