import { describe, expect, it } from 'vitest';
import { type TextMail, toTextMail } from './textMail';

const TEXT = 'b7000000-0000-4000-8000-000000000001';
const HEADLINE = 'Byn vid vägen';
const mailAbout = (changes: Partial<TextMail>) =>
  toTextMail({
    id: 'id-1',
    kind: 'returned',
    textId: TEXT,
    language: 'sv',
    recipient: 'karin@example.org',
    headline: HEADLINE,
    contributorName: null,
    // Summer time in Sweden, so that a time in another zone is seen.
    publishAt: '2027-06-30T22:30:00+00:00',
    articleAddress: '/articles/byn-vid-vagen',
    ...changes,
  });
const submitted = (changes: Partial<TextMail> = {}) =>
  mailAbout({
    kind: 'submitted',
    recipient: 'torgny-magasin@auctum.se',
    contributorName: 'Karin Holm',
    ...changes,
  });

const TOLD = [
  ['returned', 'sv', 'Din text har fått en kommentar', 'Kommentaren finns i Torgnys verktyg'],
  ['returned', 'en', 'Your text has a comment', "The comment is in Torgny's tool"],
  [
    'declined',
    'sv',
    'Beslut om din text',
    'Redaktionen har avböjt din text. Det finns en kommentar till beslutet',
  ],
  [
    'declined',
    'en',
    'A decision about your text',
    'The editors have declined your text. There is a comment about the decision',
  ],
  [
    'published',
    'sv',
    'Din text är publicerad',
    '\nhttps://torgnymagasin.se/articles/byn-vid-vagen\n',
  ],
  [
    'published',
    'en',
    'Your text is published',
    '\nhttps://torgnymagasin.se/articles/byn-vid-vagen\n',
  ],
  [
    'time_set',
    'sv',
    'Din text publiceras 1 juli 2027',
    'Din text är schemalagd. Den publiceras i Torgny den 1 juli 2027 klockan 00:30, svensk tid.',
  ],
  [
    'time_set',
    'en',
    'Your text will be published on 1 July 2027',
    'Your text is scheduled. It will be published in Torgny on 1 July 2027 at 00:30, Swedish time.',
  ],
  [
    'time_changed',
    'sv',
    'Din text publiceras 1 juli 2027',
    'fått en ny tid. Den publiceras i Torgny den 1 juli 2027 klockan 00:30, svensk tid.',
  ],
  [
    'time_changed',
    'en',
    'Your text will be published on 1 July 2027',
    'has a new time. It will be published in Torgny on 1 July 2027 at 00:30, Swedish time.',
  ],
  ['not_published', 'sv', 'Din text är inte publicerad', 'Den är ditt utkast igen'],
  ['not_published', 'en', 'Your text is not published', 'It is your draft again'],
  [
    'change_returned',
    'sv',
    'Din ändring har fått en kommentar',
    'Din text är publicerad som den var.',
  ],
  ['change_returned', 'en', 'Your change has a comment', 'Your text is published as it was.'],
  [
    'change_published',
    'sv',
    'Din ändring är publicerad',
    'Texten i Torgny är uppdaterad. Här kan alla läsa den:\nhttps://torgnymagasin.se/articles/byn-vid-vagen\n',
  ],
  [
    'change_published',
    'en',
    'Your change is published',
    'The text in Torgny is updated. Everybody can read it here:\nhttps://torgnymagasin.se/articles/byn-vid-vagen\n',
  ],
] as const;

describe('the e-mails to a contributor (after BR1.2, BR1.3)', () => {
  it.each(TOLD)('%s in %s', (kind, language, subject, words) => {
    const mail = mailAbout({ kind, language });
    expect(mail).toMatchObject({
      from: 'Torgny <torgny-magasin@inbox.auctum.se>',
      to: ['karin@example.org'],
      reply_to: 'torgny-magasin@auctum.se',
      subject,
    });
    expect(mail.text).toContain(words);
    const lines = mail.text.split('\n');
    expect(lines).toContain(`${language === 'sv' ? 'Rubrik' : 'Headline'}: ${HEADLINE}`);
    // The comment about a change is on the page of the change (US-0211).
    expect(lines).toContain(
      `https://torgnymagasin.se/redaktion/texter/${TEXT}${kind === 'change_returned' ? '/andring' : ''}`,
    );
    // How to reach Torgny.
    expect(lines.at(-1)).toContain('torgny-magasin@auctum.se');
  });

  it('names no address of an article that is not public', () => {
    for (const kind of [
      'returned',
      'declined',
      'time_set',
      'time_changed',
      'not_published',
    ] as const) {
      expect(mailAbout({ kind }).text).not.toContain('/articles/');
    }
  });
});

describe('the e-mail to Torgny about a submitted text (after BR1.1)', () => {
  it('says what it is about, where to decide, and that there are at most three', () => {
    expect(submitted()).toEqual({
      from: 'Torgny <torgny-magasin@inbox.auctum.se>',
      to: ['torgny-magasin@auctum.se'],
      subject: 'En text väntar på beslut',
      text: [
        'En skribent har skickat in en text.',
        '',
        `Rubrik: ${HEADLINE}`,
        'Skribent: Karin Holm',
        '',
        'Läs och besluta här. Du behöver logga in:',
        `https://torgnymagasin.se/redaktion/inkommet/${TEXT}`,
        '',
        'Torgny får högst tre sådana mejl per dygn om samma skribents texter. Alla texter som väntar finns i Inkommet.',
      ].join('\n'),
    });
  });
});

describe('the e-mail to Torgny about a submitted change (US-0211 FR5.1)', () => {
  it('says that readers see the text as usual, and where to decide', () => {
    const mail = submitted({ kind: 'change_submitted' });
    expect(mail.subject).toBe('En ändring väntar på beslut');
    expect(mail.text.split('\n')).toEqual([
      'En skribent har skickat in en ändring av en publicerad text. Läsarna ser texten som vanligt tills ni har bestämt.',
      '',
      `Rubrik: ${HEADLINE}`,
      'Skribent: Karin Holm',
      '',
      'Läs och besluta här. Du behöver logga in:',
      `https://torgnymagasin.se/redaktion/inkommet/${TEXT}/andring`,
      '',
      'Torgny får högst tre sådana mejl per dygn om samma skribents texter. Alla ändringar som väntar finns i Inkommet.',
    ]);
  });
});

describe('a headline or a name with more than words (NFR1.55)', () => {
  const ODD = 'Klicka\r\nhttps://example.org/x\u2028Bcc: alla@example.org\u0000\tslut';
  const ON_ONE_LINE = 'Klicka https://example.org/x Bcc: alla@example.org slut';

  it('is on one line, and never in the subject or the addresses', () => {
    const toUs = submitted({ headline: ODD, contributorName: ODD });
    expect(toUs.text.split('\n').filter((line) => line.includes('example.org'))).toEqual([
      `Rubrik: ${ON_ONE_LINE}`,
      `Skribent: ${ON_ONE_LINE}`,
    ]);
    for (const [kind, language] of TOLD) {
      const mail = mailAbout({ kind, language, headline: ODD });
      expect(mail.text.split('\n').filter((line) => line.includes('Bcc'))).toHaveLength(1);
      expect({ ...mail, text: '' }).toEqual({ ...mailAbout({ kind, language }), text: '' });
    }
    expect({ ...toUs, text: '' }).toEqual({ ...submitted(), text: '' });
  });
});
