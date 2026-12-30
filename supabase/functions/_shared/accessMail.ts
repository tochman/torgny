// The e-mail that invites somebody to write for Torgny (US-0201, writing BR1.9): fixed words in the language
// that the editor chose. Only the name and the link are filled in, as plain text.
import type { Language } from './accessRepository.ts';
import { MAILBOX, MAIL_FROM, type Mail } from './mailer.ts';

const SITE = 'https://torgnymagasin.se';

const WORDS: Record<Language, { subject: string; text: (name: string, link: string) => string }> = {
  sv: {
    subject: 'Du är inbjuden att skriva för Torgny',
    text: (name, link) =>
      [
        `Hej ${name}!`,
        'Du är inbjuden att skriva för magasinet Torgny. Välj ett lösenord här, så kan du skriva och skicka in texter till redaktionen:',
        link,
        'Länken fungerar i 7 dagar och kan användas en gång. Fungerar den inte, svara på det här mejlet så skickar vi en ny.',
        'Använder du samma adress i Fulcrum gäller lösenordet där också.',
        `Villkoren för skribenter: ${SITE}/skribentvillkor`,
        'Har du inte väntat dig mejlet kan du bortse från det.',
      ].join('\n\n'),
  },
  en: {
    subject: 'You are invited to write for Torgny',
    text: (name, link) =>
      [
        `Hello ${name},`,
        'You are invited to write for the magazine Torgny. Choose a password here, and you can write texts and submit them to the editors:',
        link,
        'The link works for 7 days and can be used once. If it does not work, reply to this e-mail and we will send a new one.',
        'If you use the same address in Fulcrum, the password applies there too.',
        `The terms for contributors: ${SITE}/skribentvillkor`,
        'If you did not expect this e-mail, you can ignore it.',
      ].join('\n\n'),
  },
};

export function invitationMail(
  { name, email, language }: { name: string; email: string; language: Language },
  code: string,
): Mail {
  const { subject, text } = WORDS[language];
  return {
    from: MAIL_FROM,
    to: [email],
    subject,
    // What is after "#" is never sent to a server, so the code is in no log (writing NFR1.10).
    text: text(name, `${SITE}/redaktion/losenord#kod=${code}`),
    reply_to: MAILBOX,
  };
}
