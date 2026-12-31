import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Article } from '../domain/article';
import { parseArticleBody } from '../domain/articleBody';
import { LANGUAGE_STORAGE_KEY } from '../i18n/language';
import { makeArticle, makeContributor, makeExternalArticle } from '../test/factories';
import { renderWithProviders } from '../test/render';
import { ArticleView } from './ArticleView';

const RICH_BODY = [
  'Första stycket.',
  '## En mellanrubrik',
  '> Ett citat som sticker ut.',
  '![Vindkraftverk i dimma](/images/sample/turbines.webp) Vindkraft i Nordsjön. | Foto: Erik Wilde / CC BY-SA 2.0',
  'Sista stycket\nsom fortsätter.',
].join('\n\n');

describe('ArticleView (FR7)', () => {
  it('renders hero, byline, reading column and author box', () => {
    renderWithProviders(<ArticleView article={makeArticle()} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Europas energipolitik kräver nya prioriteringar');
    expect(screen.getByTestId('article-format-label')).toHaveTextContent('Analys');
    expect(screen.getByTestId('article-kicker')).toHaveTextContent('Europa · Energi');
    expect(screen.getByTestId('article-standfirst')).toHaveTextContent('Klimatmål');
    expect(screen.getByTestId('article-lead-image')).toHaveTextContent('Foto: Erik Wilde / CC BY-SA 2.0');
    expect(screen.getByRole('img', { name: 'Vindkraftverk' })).toHaveAttribute('fetchpriority', 'high');

    const byline = screen.getByTestId('article-byline');
    expect(within(byline).getByRole('link', { name: 'Bart Ketling' })).toHaveAttribute('href', '/skribenter/bart-ketling');
    expect(byline).toHaveTextContent('Politisk analytiker');
    expect(screen.getByTestId('article-date')).toHaveAttribute('datetime', '2026-12-01T07:00:00Z');
    expect(screen.getByTestId('article-date')).toHaveTextContent('1 december 2026');
    expect(screen.getByTestId('article-reading-time')).toHaveTextContent('1 min läsning');
    expect(screen.getByTestId('article-language')).toHaveTextContent('Svenska');

    expect(screen.getByTestId('article-body').querySelectorAll('p')).toHaveLength(2);

    const author = screen.getByRole('complementary', { name: 'Om skribenten' });
    expect(author).toHaveTextContent('Skriver om energi');
    expect(within(author).getByRole('link', { name: 'Alla 3 artiklar →' })).toHaveAttribute('href', '/skribenter/bart-ketling');
  });

  it.each([
    ['editorial', 'Redaktionellt'],
    ['contributor', 'Skribent'],
    ['external_analysis', 'Extern analys'],
    ['sponsored', 'Sponsrat'],
  ] as const)('names the %s origin beside the format (FR1.1, FR1.4)', (origin, text) => {
    renderWithProviders(<ArticleView article={makeArticle({ origin })} />);
    expect(screen.getByTestId('origin-label')).toHaveTextContent(text);
    expect(screen.getByTestId('article-format-label')).toHaveTextContent('Analys');
  });

  it('shows an article in an unknown format without a format label (FR2.2)', () => {
    renderWithProviders(<ArticleView article={makeArticle({ format: undefined })} />);
    expect(screen.queryByTestId('article-format-label')).not.toBeInTheDocument();
    expect(screen.getByTestId('article-body')).toHaveTextContent(/./);
  });

  it('renders subheadings, pull quotes and figures from the body', () => {
    renderWithProviders(<ArticleView article={makeArticle({ body: RICH_BODY })} />);
    const body = screen.getByTestId('article-body');
    expect(within(body).getByRole('heading', { level: 2, name: 'En mellanrubrik' })).toBeInTheDocument();
    expect(screen.getByTestId('pull-quote')).toHaveTextContent('Ett citat som sticker ut.');
    const figure = screen.getByTestId('article-figure');
    expect(within(figure).getByRole('img', { name: 'Vindkraftverk i dimma' })).toBeInTheDocument();
    expect(figure).toHaveTextContent('Vindkraft i Nordsjön. Foto: Erik Wilde / CC BY-SA 2.0');
    expect(body).toHaveTextContent('Sista stycket som fortsätter.');
  });

  it('shows lists, bold, italics and links (editor tool FR4.2, FR4.3)', () => {
    const marked =
      'Ett **starkt** och *kursivt* ord.\n\n- [EU](/eu)\n- [Riksdagen](https://example.org/r)\n\n2. två\n3. tre';
    renderWithProviders(<ArticleView article={makeArticle({ body: marked })} />);
    const body = screen.getByTestId('article-body');
    expect(body.querySelector('strong')).toHaveTextContent('starkt');
    expect(body.querySelector('em')).toHaveTextContent('kursivt');
    expect(body.querySelectorAll('ul li')).toHaveLength(2);
    expect(body.querySelector('ol')).toHaveAttribute('start', '2');
    const inside = within(body).getByRole('link', { name: 'EU' });
    expect(inside).toHaveAttribute('href', '/eu');
    expect(inside).not.toHaveAttribute('rel');
    expect(within(body).getByRole('link', { name: 'Riksdagen' })).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows HTML and unsafe links as text (editor tool FR4.3)', () => {
    const body = '<img src=x onerror=alert(1)> <script>alert(1)</script> [klicka](javascript:alert(1))';
    renderWithProviders(<ArticleView article={makeArticle({ body })} />);
    const shown = screen.getByTestId('article-body');
    expect(shown).toHaveTextContent(body);
    expect(shown.querySelector('img, script, a')).toBeNull();
  });

  it("shows a contributor's text with name, link, label and language (US-0201 AC5.1.1, AC5.1.2)", () => {
    renderWithProviders(
      <ArticleView article={makeArticle({ origin: 'contributor', language: 'en' })} />,
    );
    expect(screen.getByTestId('origin-label')).toHaveTextContent('Skribent');
    expect(screen.getByTestId('article-contributor-link')).toHaveAttribute(
      'href',
      '/skribenter/bart-ketling',
    );
    expect(screen.getByTestId('article-contributor-link')).toHaveTextContent('Bart Ketling');
    expect(screen.getByTestId('article-language')).toHaveTextContent('Engelska');
    expect(screen.getByRole('article')).toHaveAttribute('lang', 'en');
  });

  it('shows a writer without an address as plain text (US-0201 NFR7.61)', () => {
    const contributor = { name: 'Karin Testskribent' };
    renderWithProviders(<ArticleView article={{ ...makeArticle(), contributor }} />);
    expect(screen.getByTestId('article-byline')).toHaveTextContent('Karin Testskribent');
    expect(screen.queryByTestId('article-contributor-link')).not.toBeInTheDocument();
    expect(screen.queryByTestId('author-box')).not.toBeInTheDocument();
  });

  it('leaves out a missing author, date and language, for the preview (editor tool FR6.1)', () => {
    const article = makeArticle();
    const draft = { ...article, contributor: undefined, publishedAt: undefined, language: undefined };
    renderWithProviders(<ArticleView article={draft} />);
    for (const part of ['article-contributor-link', 'article-date', 'article-language', 'author-box']) {
      expect(screen.queryByTestId(part)).not.toBeInTheDocument();
    }
    expect(screen.getByTestId('article')).not.toHaveAttribute('lang');
  });

  it('omits optional parts when absent and keeps the article language (FR7.5, FR5.2)', () => {
    const article = makeArticle({
      language: 'en',
      standfirst: undefined,
      topic: undefined,
      coverageArea: undefined,
      leadImageUrl: undefined,
      leadImageAlt: undefined,
      leadImageCredit: undefined,
      contributor: makeContributor({ portraitUrl: undefined, articleCount: 1 }),
    });
    renderWithProviders(<ArticleView article={article} />);

    expect(screen.queryByTestId('article-standfirst')).not.toBeInTheDocument();
    expect(screen.queryByTestId('article-kicker')).not.toBeInTheDocument();
    expect(screen.queryByTestId('article-lead-image')).not.toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByTestId('article')).toHaveAttribute('lang', 'en');
    expect(screen.getByTestId('article-byline')).toHaveAttribute('lang', 'sv');
    expect(screen.getByTestId('article-language')).toHaveTextContent('Engelska');
    expect(screen.getByTestId('author-box-link')).toHaveTextContent('1 artikel');
  });

  it('shows an external analysis with its source as author, and no contributor (review FR4.5)', () => {
    renderWithProviders(<ArticleView article={makeExternalArticle()} />);
    const byline = screen.getByTestId('article-byline');
    expect(within(byline).getByTestId('article-source')).toHaveTextContent('Riksdagsmonitor');
    expect(within(byline).queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByTestId('author-box')).not.toBeInTheDocument();
    expect(screen.getByTestId('origin-label')).toHaveTextContent('Extern analys');
    // The statement stands before the text, and the sources after it (review FR5.1).
    const body = screen.getByTestId('article-body');
    expect(body.compareDocumentPosition(screen.getByTestId('analysis-statement'))).toBe(
      Node.DOCUMENT_POSITION_PRECEDING,
    );
    expect(body.compareDocumentPosition(screen.getByTestId('analysis-sources'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('shows every heading, list, link and table of an external analysis, and HTML as text (review FR4.4)', () => {
    const body = [
      '# Ett\n### Tre\n###### Sex\nText med [länk](https://example.org/l) och [plats](#a).',
      '- Punkt',
      '| A | B |\n|---|---|\n| 1 | 2 |',
      '<script>alert(1)</script>',
    ].join('\n\n');
    renderWithProviders(<ArticleView article={makeExternalArticle({ body })} />);
    const shown = within(screen.getByTestId('article-body'));
    expect(shown.getByRole('heading', { level: 2, name: 'Ett' })).toBeInTheDocument();
    expect(shown.getByRole('heading', { level: 3, name: 'Tre' })).toBeInTheDocument();
    expect(shown.getByRole('heading', { level: 4, name: 'Sex' })).toBeInTheDocument();
    expect(shown.getAllByRole('link').map((link) => link.textContent)).toEqual(['länk']);
    expect(shown.getByRole('listitem')).toHaveTextContent('Punkt');
    expect(
      within(shown.getByRole('group', { name: 'Tabell 1, kan rullas i sidled' })).getAllByRole('cell'),
    ).toHaveLength(2);
    expect(screen.getByTestId('article-body')).toHaveTextContent('<script>alert(1)</script>');
    expect(screen.getByTestId('article-body').querySelector('script')).toBeNull();
  });

  it('links to the other side of an opposing pair (FR2.5)', () => {
    const article = makeArticle({
      format: 'opposing_view',
      pair: { slug: 'nej', headline: 'Nej, försvaret bör vara nationellt', contributorName: 'Sofia Nilsson' },
    });
    renderWithProviders(<ArticleView article={article} />);
    const pair = screen.getByTestId('article-pair');
    expect(within(pair).getByRole('link', { name: 'Nej, försvaret bör vara nationellt' })).toHaveAttribute('href', '/articles/nej');
    expect(pair).toHaveTextContent('av Sofia Nilsson');
  });

  it.each([
    ['sv', 'en', 'Samma analys på engelska'],
    ['sv', 'sv', 'Samma analys på svenska'],
    ['en', 'en', 'The same analysis in English'],
    ['en', 'sv', 'The same analysis in Swedish'],
  ] as const)('links to the same analysis, with the interface in %s and the other article in %s (languages FR1.1, FR1.2)', (shown, language, text) => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, shown);
    const languageVersion = { slug: 'the-heat', headline: 'The heat', language };
    renderWithProviders(<ArticleView article={makeExternalArticle({ languageVersion })} />);
    // The whole name: nothing about a translation, an original or a check.
    const link = screen.getByRole('link', { name: `${text} The heat` });
    expect(link).toHaveAttribute('href', '/articles/the-heat');
    expect(link).toHaveAttribute('hreflang', language);
    expect(within(link).getByText('The heat')).toHaveAttribute('lang', language);
    expect(link.compareDocumentPosition(screen.getByTestId('article-body'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('has no such link when the analysis is published in one language (languages FR1.3)', () => {
    renderWithProviders(<ArticleView article={makeExternalArticle()} />);
    expect(screen.queryByTestId('article-language-version')).not.toBeInTheDocument();
  });

  it.each([
    ['sv', 'machine', 'Den här artikeln är en maskinöversättning.'],
    ['sv', 'reviewed', 'Den här artikeln är en översättning som Torgnys redaktion har granskat.'],
    ['sv', 'author_approved', 'Den här artikeln är en översättning som författaren har godkänt.'],
    ['sv', undefined, 'Den här artikeln är en översättning.'],
    ['en', 'machine', 'This article is a machine translation.'],
    ['en', 'reviewed', 'This article is a translation that Torgny’s editors have reviewed.'],
    ['en', 'author_approved', 'This article is a translation that the author has approved.'],
  ] as const)('says in %s how a translation marked %s was made (translations FR3.2)', (shown, mark, text) => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, shown);
    renderWithProviders(<ArticleView article={makeArticle({ translation: { isTranslation: true, mark } })} />);
    const line = screen.getByTestId('article-translation-mark');
    expect(line).toHaveTextContent(text);
    expect(line).toHaveAttribute('lang', shown);
    expect(line.compareDocumentPosition(screen.getByTestId('article-body'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    // The original is not public, so nothing leads to it (translations FR3.3).
    expect(screen.queryByTestId('article-translation')).not.toBeInTheDocument();
  });

  it.each([
    ['en', 'Read the article in English The heat'],
    ['sv', 'Läs artikeln på svenska The heat'],
  ] as const)('leads to the version in %s, in that language, and calls no original a translation (translations FR3.1, FR3.2, NFR2)', (language, name) => {
    const other = { slug: 'the-heat', headline: 'The heat', language };
    renderWithProviders(<ArticleView article={makeArticle({ translation: { isTranslation: false, other } })} />);
    const link = screen.getByRole('link', { name });
    expect(link).toHaveAttribute('href', '/articles/the-heat');
    expect(link).toHaveAttribute('hreflang', language);
    expect(link.closest('[lang]')).toHaveAttribute('lang', language);
    expect(screen.queryByTestId('article-translation-mark')).not.toBeInTheDocument();
  });

  it('says nothing about languages on an article without a link (translations FR3.3)', () => {
    renderWithProviders(<ArticleView article={makeArticle()} />);
    expect(screen.queryByTestId('article-translation')).not.toBeInTheDocument();
    expect(screen.queryByTestId('article-translation-mark')).not.toBeInTheDocument();
  });

  it.each([
    ['sv', 'Rättad 9 december 2026', 'Rättelser', ['Vad som ändrades', 'Varför']],
    ['en', 'Corrected 9 December 2026', 'Corrections', ['What was changed', 'Why']],
  ] as const)('leads from the date to the corrections under the text, with the interface in %s (corrections FR4.1 to FR4.3)', (shown, line, title, labels) => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, shown);
    const corrections = [
      { whatChanged: 'Namnet är Ek.', why: 'Fel i källan.', publishedAt: '2026-12-09T08:00:00Z' },
      { whatChanged: 'Årtalet är 1994.', why: 'Skrivfel.', publishedAt: '2026-12-05T08:00:00Z' },
    ];
    renderWithProviders(<ArticleView article={makeArticle({ language: 'sv', corrections })} />);

    const section = screen.getByRole('region', { name: title });
    const link = within(screen.getByTestId('article-byline')).getByRole('link', { name: line });
    expect(link).toHaveAttribute('href', `#${section.id}`);
    expect(screen.getByTestId('article-date')).toHaveAttribute('datetime', '2026-12-01T07:00:00Z');

    expect(screen.getByTestId('article-body').compareDocumentPosition(section)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    const items = within(section).getAllByTestId('article-correction');
    expect(items.map((item) => item.querySelector('time')?.dateTime)).toEqual(corrections.map(({ publishedAt }) => publishedAt));
    const [first] = items as [HTMLElement];
    expect(within(first).getAllByRole('term').map((term) => term.textContent)).toEqual(labels);
    expect(within(first).getAllByRole('definition').map((item) => item.textContent)).toEqual(['Namnet är Ek.', 'Fel i källan.']);
    // The headings are in the interface language and the correction in that of the article.
    expect(section).toHaveAttribute('lang', shown);
    expect(within(first).getByText('Namnet är Ek.')).toHaveAttribute('lang', 'sv');
  });

  it('says nothing about corrections on an article without any (corrections FR4.1)', () => {
    renderWithProviders(<ArticleView article={makeArticle()} />);
    expect(screen.queryByTestId('article-corrected')).not.toBeInTheDocument();
    expect(screen.queryByTestId('article-corrections')).not.toBeInTheDocument();
  });

  describe('the dates by the author (US-0108)', () => {
    /** The texts by the date of publication, in order, for an article published on 1 December. */
    const shownDates = (article: Partial<Article>) => {
      renderWithProviders(<ArticleView article={makeArticle(article)} />);
      return [...screen.getByTestId('article-byline').querySelectorAll('time')].map((time) => time.textContent);
    };
    const correctedAt = (publishedAt: string) => ({ corrections: [{ whatChanged: 'Namnet.', why: 'Fel.', publishedAt }] });

    it.each([
      ['sv', ['1 december 2026', 'Först publicerad 20 november 2026', 'Uppdaterad 8 december 2026', 'Rättad 5 december 2026']],
      ['en', ['1 December 2026', 'First published 20 November 2026', 'Updated 8 December 2026', 'Corrected 5 December 2026']],
    ] as const)('shows each with its own date, with the interface in %s (FR1.1, FR2.1, FR3.2, FR3.3, FR4.2)', (language, texts) => {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
      const dates = { firstPublishedAt: '2026-11-20T08:00:00Z', changedAt: '2026-12-08T08:00:00Z' };
      expect(shownDates({ ...dates, ...correctedAt('2026-12-05T08:00:00Z') })).toEqual(texts);
      expect(screen.getByTestId('article-first-published')).toHaveAttribute('datetime', dates.firstPublishedAt);
      const updated = screen.getByTestId('article-updated');
      expect(updated).toHaveAttribute('datetime', dates.changedAt);
      // The correction leads to its text. An update is only a date.
      expect(updated.closest('a')).toBeNull();
      expect(screen.getByTestId('article-corrected')).toHaveAttribute('href', '#corrections');
    });

    it('shows only the date of publication on an article that has not changed, whatever its row says (FR1.4, FR1.5)', () => {
      expect(shownDates({ updatedAt: '2026-12-09T08:00:00Z' })).toEqual(['1 december 2026']);
    });

    // 22.30 and 23.30 UTC are before and after midnight in Sweden, and on the same day in UTC.
    it.each([
      ['the update first', '2026-12-05T08:00:00Z', '2026-12-05T09:00:00Z', false],
      ['the correction first', '2026-12-05T09:00:00Z', '2026-12-05T08:00:00Z', false],
      ['the same day only in Sweden', '2026-12-04T23:30:00Z', '2026-12-05T09:00:00Z', false],
      ['the same day only in UTC', '2026-12-05T23:30:00Z', '2026-12-05T22:30:00Z', true],
    ])('shows an update beside a correction only from another Swedish day: %s (FR3.1, FR3.2)', (_, changedAt, corrected, isShown) => {
      const texts = shownDates({ changedAt, ...correctedAt(corrected) });
      expect(texts).toContain('Rättad 5 december 2026');
      expect(texts.some((text) => text?.startsWith('Uppdaterad'))).toBe(isShown);
    });

    it('shows the update when the correction is gone (FR3.4)', () => {
      expect(shownDates({ changedAt: '2026-12-05T08:00:00Z', corrections: [] })).toEqual(['1 december 2026', 'Uppdaterad 5 december 2026']);
    });

    it('does not show the first date when it is the day of publication (FR2.2)', () => {
      expect(shownDates({ firstPublishedAt: '2026-12-01T05:00:00Z' })).toEqual(['1 december 2026']);
    });
  });

  it('links the credit of an image from Wikimedia Commons to its page, in the same tab (commons FR3.3, FR3.4)', () => {
    const page = 'https://commons.wikimedia.org/wiki/File:Riksdagshuset.jpg';
    renderWithProviders(
      <ArticleView
        article={makeArticle({
          leadImageCredit: 'Foto: Anna Ek, CC BY-SA 4.0, via Wikimedia Commons',
          leadImageSourceUrl: page,
          body: `![Riksdagshuset](/a.webp) Riksdagen. | [Foto: Bo, CC0, via Wikimedia Commons](${page})`,
        })}
      />,
    );
    const lead = within(screen.getByTestId('article-lead-image')).getByRole('link', {
      name: 'Foto: Anna Ek, CC BY-SA 4.0, via Wikimedia Commons',
    });
    expect(lead).toHaveAttribute('href', page);
    expect(lead).toHaveAttribute('rel', 'noopener');
    expect(lead).not.toHaveAttribute('target');
    const figure = within(screen.getByTestId('article-figure')).getByRole('link', {
      name: 'Foto: Bo, CC0, via Wikimedia Commons',
    });
    expect(figure).toHaveAttribute('href', page);
  });

  it('shows a credit without a Commons page as plain text, as before (commons NFR7)', () => {
    renderWithProviders(<ArticleView article={makeArticle({ body: RICH_BODY })} />);
    expect(screen.queryByTestId('credit-link')).not.toBeInTheDocument();
    expect(screen.getByTestId('article-figure')).toHaveTextContent('Foto: Erik Wilde / CC BY-SA 2.0');
  });
});

describe('parseArticleBody', () => {
  it('splits blocks and recognises each kind', () => {
    expect(parseArticleBody(RICH_BODY).map((block) => block.kind)).toEqual([
      'paragraph',
      'heading',
      'quote',
      'figure',
      'paragraph',
    ]);
  });

  it('treats unsafe or malformed image lines as paragraphs and ignores empty blocks', () => {
    const blocks = parseArticleBody('![x](javascript:alert(1))\n\n\n\n![y](/a.webp)');
    expect(blocks[0]?.kind).toBe('paragraph');
    expect(blocks[1]).toEqual({ kind: 'figure', src: '/a.webp', alt: 'y' });
    expect(blocks).toHaveLength(2);
    expect(parseArticleBody('   ')).toEqual([]);
  });

  it('joins multi-line quotes', () => {
    expect(parseArticleBody('> rad ett\n> rad två')).toEqual([{ kind: 'quote', text: 'rad ett rad två' }]);
  });
});
