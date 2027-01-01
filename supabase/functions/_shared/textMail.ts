// The e-mails about contributors' texts (US-0201, after BR1.1 to BR1.3) and changes to them (US-0211): fixed words, where only the headline, a name,
// a time and an address are filled in, as plain text. An e-mail is made only from its row in the queue, so a new attempt
// is the same request and the mail service sends it once (after BR2.4).
import type { Language } from './accessRepository.ts';
import { MAILBOX, MAIL_FROM, type Mail } from './mailer.ts';

const SITE = 'https://torgnymagasin.se';

/** What a contributor is told. Torgny itself is only told about submitted texts and changes. */
type Told =
  | 'returned'
  | 'declined'
  | 'published'
  | 'time_set'
  | 'time_changed'
  | 'not_published'
  | 'change_returned'
  | 'change_published';

/** An e-mail as public.mail_next gives it. */
export interface TextMail {
  id: string;
  kind: 'submitted' | 'change_submitted' | Told;
  textId: string;
  language: Language;
  recipient: string;
  headline: string;
  contributorName: string | null;
  publishAt: string | null;
  articleAddress: string | null;
}

interface Filled {
  /** The day, for the subject. */
  day: string;
  /** The day and the time, in Swedish time. */
  time: string;
  article: string;
}

interface Words {
  told: Record<Told, { subject: (filled: Filled) => string; says: (filled: Filled) => string }>;
  headline: string;
  open: string;
  reach: string;
}

const WORDS: Record<Language, Words> = {
  sv: {
    told: {
      returned: {
        subject: () => 'Din text har fått en kommentar',
        says: () =>
          'Redaktionen har returnerat din text med en kommentar. Kommentaren finns i Torgnys verktyg. Där kan du ändra texten och skicka in den igen.',
      },
      declined: {
        subject: () => 'Beslut om din text',
        says: () =>
          'Redaktionen har avböjt din text. Det finns en kommentar till beslutet i Torgnys verktyg.',
      },
      published: {
        subject: () => 'Din text är publicerad',
        says: ({ article }) =>
          `Din text är publicerad i Torgny. Här kan alla läsa den:\n${article}`,
      },
      time_set: {
        subject: ({ day }) => `Din text publiceras ${day}`,
        says: ({ time }) =>
          `Din text är schemalagd. Den publiceras i Torgny den ${time}, svensk tid.`,
      },
      time_changed: {
        subject: ({ day }) => `Din text publiceras ${day}`,
        says: ({ time }) =>
          `Din text har fått en ny tid. Den publiceras i Torgny den ${time}, svensk tid.`,
      },
      not_published: {
        subject: () => 'Din text är inte publicerad',
        says: () =>
          'Din text är inte publicerad i Torgny. Den är ditt utkast igen. Du kan ändra den och skicka in den igen.',
      },
      change_returned: {
        subject: () => 'Din ändring har fått en kommentar',
        says: () =>
          'Redaktionen har returnerat din ändring med en kommentar. Din text är publicerad som den var. Kommentaren finns i Torgnys verktyg. Där kan du arbeta om ändringen och skicka in den igen.',
      },
      change_published: {
        subject: () => 'Din ändring är publicerad',
        says: ({ article }) =>
          `Redaktionen har godkänt din ändring. Texten i Torgny är uppdaterad. Här kan alla läsa den:\n${article}`,
      },
    },
    headline: 'Rubrik',
    open: 'Öppna texten här. Du behöver logga in:',
    reach: `Har du frågor? Svara på det här mejlet eller skriv till Torgny på ${MAILBOX}.`,
  },
  en: {
    told: {
      returned: {
        subject: () => 'Your text has a comment',
        says: () =>
          "The editors have returned your text with a comment. The comment is in Torgny's tool. There you can change the text and submit it again.",
      },
      declined: {
        subject: () => 'A decision about your text',
        says: () =>
          "The editors have declined your text. There is a comment about the decision in Torgny's tool.",
      },
      published: {
        subject: () => 'Your text is published',
        says: ({ article }) =>
          `Your text is published in Torgny. Everybody can read it here:\n${article}`,
      },
      time_set: {
        subject: ({ day }) => `Your text will be published on ${day}`,
        says: ({ time }) =>
          `Your text is scheduled. It will be published in Torgny on ${time}, Swedish time.`,
      },
      time_changed: {
        subject: ({ day }) => `Your text will be published on ${day}`,
        says: ({ time }) =>
          `Your text has a new time. It will be published in Torgny on ${time}, Swedish time.`,
      },
      not_published: {
        subject: () => 'Your text is not published',
        says: () =>
          'Your text is not published in Torgny. It is your draft again. You can change it and submit it again.',
      },
      change_returned: {
        subject: () => 'Your change has a comment',
        says: () =>
          "The editors have returned your change with a comment. Your text is published as it was. The comment is in Torgny's tool. There you can work on the change and submit it again.",
      },
      change_published: {
        subject: () => 'Your change is published',
        says: ({ article }) =>
          `The editors have approved your change. The text in Torgny is updated. Everybody can read it here:\n${article}`,
      },
    },
    headline: 'Headline',
    open: 'Open the text here. You need to sign in:',
    reach: `Do you have questions? Reply to this e-mail or write to Torgny at ${MAILBOX}.`,
  },
};

/** Without line breaks and control characters, so that a headline or a name cannot look like more of the e-mail (NFR1.55). */
const onOneLine = (text: string) => text.replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, ' ').trim();

function timesOf(publishAt: string | null, language: Language): { day: string; time: string } {
  if (!publishAt) return { day: '', time: '' };
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(language === 'sv' ? 'sv-SE' : 'en-GB', {
      ...options,
      timeZone: 'Europe/Stockholm',
    }).format(new Date(publishAt));
  const day = format({ day: 'numeric', month: 'long', year: 'numeric' });
  const clock = format({ hour: '2-digit', minute: '2-digit' });
  return { day, time: `${day} ${language === 'sv' ? 'klockan' : 'at'} ${clock}` };
}

/** To Torgny's mailbox, only in Swedish. The limit that it names is the one in public.mail_next. */
const TO_US = {
  submitted: {
    subject: 'En text väntar på beslut',
    says: 'En skribent har skickat in en text.',
    path: '',
    limit:
      'Torgny får högst tre sådana mejl per dygn om samma skribents texter. Alla texter som väntar finns i Inkommet.',
  },
  change_submitted: {
    subject: 'En ändring väntar på beslut',
    says: 'En skribent har skickat in en ändring av en publicerad text. Läsarna ser texten som vanligt tills ni har bestämt.',
    path: '/andring',
    limit:
      'Torgny får högst tre sådana mejl per dygn om samma skribents texter. Alla ändringar som väntar finns i Inkommet.',
  },
};

const submittedMail = (mail: TextMail, words: (typeof TO_US)['submitted']): Mail => ({
  from: MAIL_FROM,
  to: [mail.recipient],
  subject: words.subject,
  text: [
    words.says,
    `Rubrik: ${onOneLine(mail.headline)}\nSkribent: ${onOneLine(mail.contributorName ?? '')}`,
    `Läs och besluta här. Du behöver logga in:\n${SITE}/redaktion/inkommet/${mail.textId}${words.path}`,
    words.limit,
  ].join('\n\n'),
});

export function toTextMail(mail: TextMail): Mail {
  if (mail.kind === 'submitted' || mail.kind === 'change_submitted') {
    return submittedMail(mail, TO_US[mail.kind]);
  }
  const words = WORDS[mail.language];
  const { subject, says } = words.told[mail.kind];
  const filled = {
    ...timesOf(mail.publishAt, mail.language),
    article: `${SITE}${mail.articleAddress ?? ''}`,
  };
  // The comment about a change is on the page of the change.
  const page = mail.kind === 'change_returned' ? '/andring' : '';
  return {
    from: MAIL_FROM,
    to: [mail.recipient],
    subject: subject(filled),
    text: [
      says(filled),
      `${words.headline}: ${onOneLine(mail.headline)}`,
      `${words.open}\n${SITE}/redaktion/texter/${mail.textId}${page}`,
      words.reach,
    ].join('\n\n'),
    reply_to: MAILBOX,
  };
}
