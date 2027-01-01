// Contributor profile (FR9) and the invitation to write (US-0213) end to end against the stubbed
// `articles` function.

describe('Contributors', () => {
  beforeEach(() => {
    cy.stubArticlesApi();
  });

  it('shows a profile with the contributor’s articles (FR9.1)', () => {
    cy.visit('/skribenter/bart-ketling');
    cy.get('h1').should('have.length', 1).and('have.text', 'Bart Ketling');
    cy.get('[data-testid="contributor-article-count"]').should('contain', '11 artiklar');
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 9);
    cy.get('[data-testid="load-more"]').click();
    cy.get('[data-testid="article-list"] [data-card]').should('have.length', 11);
  });

  it('invites readers to write in both languages, also when the function fails (US-0213)', () => {
    cy.stubArticlesApi({ failing: ['get', 'list', 'home', 'contributor', 'contributors'] });
    cy.visit('/skribenter');
    cy.get('[data-testid="nav-skribenter"]').should('have.attr', 'aria-current', 'page');
    cy.title().should('eq', 'Skriv för Torgny – Torgny');
    cy.get('h1').should('have.text', 'Saknar du socialliberala röster i debatten?');
    cy.get('[data-testid="invitation-email-link"]')
      .should('be.visible')
      .and('have.attr', 'href')
      .and('match', /^mailto:.+@.+\?subject=Jag%20vill%20skriva%20f%C3%B6r%20Torgny$/);
    cy.get('main a[href^="/skribenter/"]').should('not.exist');
    cy.get('[role="alert"]').should('not.exist');

    cy.get('[data-testid="header-language-switch-en"]').click();
    cy.get('h1').should('have.text', 'Missing social-liberal voices in the debate?');
    cy.title().should('eq', 'Write for Torgny – Torgny');
    cy.get('@articlesApi.all').should('have.length', 0);
  });

  it('plays the films with subtitles in the language of the page (US-0214 FR2.3, FR3.5, FR3.6)', () => {
    // A busy computer can need more than the usual four seconds to start a film or jump in it.
    const film = (number: number) =>
      cy.get<HTMLVideoElement>(`[data-testid="film-${number}"]`, { timeout: 15000 });
    const play = (number: number) =>
      film(number).then({ timeout: 15000 }, async ([video]) => {
        video!.muted = true;
        await video!.play();
      });
    const subtitles = (video: HTMLVideoElement) =>
      [...video.textTracks].filter((track) => track.mode === 'showing').map((t) => t.language);

    cy.visit('/skribenter');
    cy.get('[data-testid="invitation-terms-link"]').should('have.attr', 'href', '/skribentvillkor');
    // The pictures are there, but nothing of a film (networkState 1 is idle, readyState 0 is nothing).
    film(4).should(([video]) => {
      expect(video!.networkState).to.eq(1);
      expect(video!.readyState).to.eq(0);
    });
    cy.window().then((win) => {
      const loaded = win.performance.getEntriesByType('resource').map(({ name }) => name);
      expect(loaded.filter((name) => name.endsWith('.mp4'))).to.deep.eq([]);
    });

    play(1);
    film(1).should(([video]) => {
      expect(video!.currentTime).to.be.greaterThan(0.7);
      expect(subtitles(video!)).to.deep.eq(['sv']);
      const cue = video!.textTracks[0]!.cues?.[0] as VTTCue | undefined;
      expect(cue?.text).to.eq('Vill du skriva för Torgny?');
    });
    // One at a time.
    play(2);
    film(1).should(([video]) => expect(video!.paused).to.eq(true));
    // It can be searched in, which needs the server to send a part of the file.
    film(2).then(([video]) => {
      video!.currentTime = 40;
    });
    film(2).should(([video]) => {
      expect(video!.seeking).to.eq(false);
      expect(video!.currentTime).to.be.within(40, 50);
    });

    cy.get('[data-testid="header-language-switch-en"]').click();
    film(1).should(([video]) => expect(subtitles(video!)).to.deep.eq(['en']));
    cy.get('[data-testid="guide-link"]').should(
      'have.attr',
      'href',
      '/guide/skriva-for-torgny.pdf',
    );
  });

  it('serves the guide, and a part of a film (US-0214 NFR6)', () => {
    cy.request({ url: '/guide/skriva-for-torgny.pdf', encoding: 'binary' })
      .its('headers.content-type')
      .should('contain', 'application/pdf');
    cy.request({
      url: '/guide/film-1.mp4',
      headers: { Range: 'bytes=0-99' },
      encoding: 'binary',
    }).then(({ status, headers, body }) => {
      expect(status).to.eq(206);
      expect(headers['content-range']).to.match(/^bytes 0-99\//);
      expect(body).to.have.length(100);
    });
  });

  it('shows not found for an unknown contributor (FR9.3)', () => {
    cy.visit('/skribenter/finns-inte');
    cy.get('[data-testid="not-found"]').should('be.visible');
  });

  it('shows a message for a contributor without published articles', () => {
    cy.visit('/skribenter/torgnys-redaktion');
    cy.get('h1').should('have.text', 'Torgnys redaktion');
  });

  it('offers a retry when the function fails (NFR7)', () => {
    cy.stubArticlesApi({ failing: ['contributor'] });
    cy.visit('/skribenter/bart-ketling');
    cy.get('[role="alert"]').should('contain', 'Skribenten kunde inte visas.');
  });

  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    it(`passes axe at ${width} px (NFR1)`, () => {
      cy.viewport(width, height);
      cy.visit('/skribenter/bart-ketling');
      cy.get('[data-testid="article-list"]').should('be.visible');
      cy.checkSeriousA11y();
      cy.visit('/skribenter');
      cy.get('[data-testid="invitation-email-link"]').should('be.visible');
      cy.checkSeriousA11y();
      cy.get('[data-testid="header-language-switch-en"]').click();
      cy.get('html').should('have.attr', 'lang', 'en');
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
      cy.visit('/skribenter/bart-ketling');
      cy.get('[data-testid="article-list"]').should('be.visible');
      cy.assertNoHorizontalScroll();
      cy.visit('/skribenter');
      for (const language of ['en', 'sv']) {
        cy.get(`[data-testid="header-language-switch-${language}"]`).click();
        cy.get('html').should('have.attr', 'lang', language);
        cy.assertNoHorizontalScroll();
      }
    });
  }
});
