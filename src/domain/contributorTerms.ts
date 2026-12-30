// The terms for contributors (US-0201 FR3): what somebody accepts before they write for Torgny. The page
// /skribentvillkor and the tool both show this text, in the same form as the privacy policy.
//
// It is an agreement, so change it only with the product owner's approval. The times in it are what the
// system does (FR11). To change it:
//   1. Change both languages.
//   2. Set the version to the day when the new text is published.
//   3. Add the same version in a new migration, in editorial.terms_versions, and say there whether everybody
//      must accept it (an important change) or not. supabase/README.md has the whole procedure.
import { COMPANY, CONTACT_EMAIL } from '../app/contact';
import type { Language } from './article';
import type { EditorialLineText } from './editorialLine';

/**
 * Whether a lawyer and the product owner have approved the text. It is a proposal until then, and the deploy
 * job in .github/workflows/ci.yml releases nothing.
 */
export const TERMS_APPROVED = false;

/** The version is the day it applies from. The newest one in the database is always the same (entry BR1.1). */
export const CONTRIBUTOR_TERMS_VERSION = '2026-12-31';

/** `{version}` and `{date}` are filled in below. */
const TEXTS: Record<Language, EditorialLineText> = {
  sv: {
    title: 'Villkor för skribenter',
    introduction: 'Det här gäller mellan dig och Torgny när du skriver för magasinet.',
    sections: [
      {
        heading: 'En redaktör bestämmer',
        points: [
          'En redaktör på Torgny bestämmer vilka texter som publiceras. Att du har skickat in en text betyder inte att den publiceras.',
          'Redaktören får ändra vad som helst i texten, rubriken och bilderna utan att fråga dig först.',
        ],
      },
      {
        heading: 'Ditt riktiga namn',
        points: [
          'Texten publiceras under ditt riktiga namn. Du kan inte vara anonym eller använda pseudonym.',
          'Du får en offentlig profil med en presentation av dig. En redaktör skriver den. Den syns när din första text är publicerad.',
        ],
      },
      {
        heading: 'Ditt eget arbete',
        points: [
          'Du har själv skrivit texten.',
          'Du har rätt att använda bilderna som du skickar in, och att låta Torgny publicera dem.',
        ],
      },
      {
        heading: 'Så får Torgny använda texten',
        points: [
          'Du behåller upphovsrätten till din text och dina bilder.',
          'Torgny får publicera dem på sin webbplats, redigera och översätta dem, och låta dem finnas kvar där.',
        ],
      },
      {
        heading: 'Ingen ersättning',
        text: 'Torgny betalar i dag inte för texter eller bilder.',
      },
      {
        heading: 'Så länge sparas texterna',
        points: [
          'En text som redaktören tackar nej till tas bort 12 månader efter beslutet.',
          'Dina utkast finns kvar så länge du har tillgång till Torgny.',
        ],
      },
      {
        heading: 'Om du slutar',
        points: [
          'Publicerade texter finns kvar, med ditt namn och din profil. Vill du att en text tas bort bestämmer en redaktör om det.',
          'Texter som inte är publicerade tas bort 30 dagar efter att din tillgång har avslutats. Texter som redan har godkänts för publicering berörs inte.',
          'En text som någon gång har varit publicerad sparas tills en administratör tar bort den, även om den inte längre syns på webbplatsen.',
        ],
      },
      {
        heading: 'Ändringar av villkoren',
        text: 'Gör vi en viktig ändring får du läsa och godkänna de nya villkoren innan du kan fortsätta skriva. Mindre ändringar, som en rättad formulering, gör vi utan att fråga.',
      },
      {
        heading: 'Version och frågor',
        text: `Version {version}. Villkoren gäller från den {date}. Torgny ges ut av ${COMPANY.sv}. Frågor om villkoren skickar du till ${CONTACT_EMAIL}.`,
      },
    ],
  },
  en: {
    title: 'Terms for contributors',
    introduction: 'This applies between you and Torgny when you write for the magazine.',
    sections: [
      {
        heading: 'An editor decides',
        points: [
          'An editor at Torgny decides which texts are published. That you have submitted a text does not mean that it will be published.',
          'The editor may change anything in the text, the headline and the pictures without asking you first.',
        ],
      },
      {
        heading: 'Your real name',
        points: [
          'The text is published under your real name. You cannot be anonymous or use a pseudonym.',
          'You get a public profile that presents you. An editor writes it. It can be seen when your first text has been published.',
        ],
      },
      {
        heading: 'Your own work',
        points: [
          'You have written the text yourself.',
          'You have the right to use the pictures that you submit, and to let Torgny publish them.',
        ],
      },
      {
        heading: 'How Torgny may use the text',
        points: [
          'You keep the copyright to your text and your pictures.',
          'Torgny may publish them on its website, edit and translate them, and keep them there.',
        ],
      },
      {
        heading: 'No payment',
        text: 'Torgny does not pay for texts or pictures today.',
      },
      {
        heading: 'How long texts are kept',
        points: [
          'A text that the editor declines is deleted 12 months after the decision.',
          'Your drafts are kept for as long as you have access to Torgny.',
        ],
      },
      {
        heading: 'If you stop writing',
        points: [
          'Published texts stay, with your name and your profile. If you want a text to be removed, an editor decides about it.',
          'Texts that are not published are deleted 30 days after your access has ended. Texts that have already been accepted for publication are not affected.',
          'A text that has once been published is kept until an administrator deletes it, even if it can no longer be seen on the website.',
        ],
      },
      {
        heading: 'Changes to the terms',
        text: 'If we make an important change, you read and accept the new terms before you can go on writing. We make smaller changes, such as a corrected phrase, without asking.',
      },
      {
        heading: 'Version and questions',
        text: `Version {version}. The terms apply from {date}. Torgny is published by ${COMPANY.en}. Send questions about the terms to ${CONTACT_EMAIL}.`,
      },
    ],
  },
};

/** The whole text in one language, with its version and date. */
export function contributorTerms(
  language: Language,
  formatDate: (iso: string) => string,
): EditorialLineText {
  const { sections, ...terms } = TEXTS[language];
  return {
    ...terms,
    sections: sections.map((section) => ({
      ...section,
      text: section.text
        ?.replace('{version}', CONTRIBUTOR_TERMS_VERSION)
        .replace('{date}', formatDate(CONTRIBUTOR_TERMS_VERSION)),
    })),
  };
}
