// The e-mails about getting in (US-0201): fixed words in the person's language. Only the name and the link are
// filled in, as plain text.
import type { Language } from './accessRepository.ts';
import { MAILBOX, MAIL_FROM, type Mail } from './mailer.ts';

const SITE = 'https://torgnymagasin.se';
/** What is after "#" is never sent to a server, so the code is in no log (writing NFR1.10). */
const linkWith = (code: string) => `${SITE}/redaktion/losenord#kod=${code}`;

interface Words {
  invited: string;
  /** The person chooses a password with the link (writing BR1.9). */
  link: (name: string, link: string) => string[];
  /**
   * The person has a password already (entry BR2.2). The same words whether the account is from Fulcrum or
   * from an earlier link, and no link with a code. Nothing about a forgotten password: that link is only sent to
   * somebody who has accepted the terms, and to an address that is confirmed (decisions BR5.3).
   */
  signIn: (name: string) => string[];
  newPassword: string;
  /** For somebody who has forgotten the password (entry BR3.7). */
  forgotten: (link: string) => string[];
}

const WORDS: Record<Language, Words> = {
  sv: {
    invited: 'Du är inbjuden att skriva för Torgny',
    link: (name, link) => [
      `Hej ${name}!`,
      'Du är inbjuden att skriva för magasinet Torgny. Välj ett lösenord här, så kan du skriva och skicka in texter till redaktionen:',
      link,
      'Länken fungerar i 7 dagar och kan användas en gång. Fungerar den inte, svara på det här mejlet så skickar vi en ny.',
      'Använder du samma adress i Fulcrum gäller lösenordet där också.',
      `Så går det till, i fyra korta filmer och en guide: ${SITE}/skribenter`,
      `Villkoren för skribenter: ${SITE}/skribentvillkor`,
      'Har du inte väntat dig mejlet kan du bortse från det.',
    ],
    signIn: (name) => [
      `Hej ${name}!`,
      'Du är inbjuden att skriva för magasinet Torgny. Logga in här, så kan du skriva och skicka in texter till redaktionen:',
      `${SITE}/redaktion`,
      'Använd lösenordet som du redan har för den här adressen, till exempel i Fulcrum.',
      `Kommer du inte in, skriv till Torgny på ${MAILBOX} så hjälper vi dig.`,
      `Så går det till, i fyra korta filmer och en guide: ${SITE}/skribenter`,
      `Villkoren för skribenter: ${SITE}/skribentvillkor`,
      'Har du inte väntat dig mejlet kan du bortse från det.',
    ],
    newPassword: 'Välj ett nytt lösenord',
    forgotten: (link) => [
      'Hej!',
      'Någon har bett om ett nytt lösenord till Torgny för den här adressen. Välj det här:',
      link,
      'Länken fungerar i en timme och kan användas en gång.',
      'Använder du samma adress i Fulcrum gäller lösenordet där också. Du loggas ut på alla andra enheter inom en timme.',
      'Var det inte du? Då kan du bortse från mejlet. Ingenting ändras förrän länken används.',
    ],
  },
  en: {
    invited: 'You are invited to write for Torgny',
    link: (name, link) => [
      `Hello ${name},`,
      'You are invited to write for the magazine Torgny. Choose a password here, and you can write texts and submit them to the editors:',
      link,
      'The link works for 7 days and can be used once. If it does not work, reply to this e-mail and we will send a new one.',
      'If you use the same address in Fulcrum, the password applies there too.',
      `How it works, in four short films and a guide (in Swedish): ${SITE}/skribenter`,
      `The terms for contributors: ${SITE}/skribentvillkor`,
      'If you did not expect this e-mail, you can ignore it.',
    ],
    signIn: (name) => [
      `Hello ${name},`,
      'You are invited to write for the magazine Torgny. Sign in here, and you can write texts and submit them to the editors:',
      `${SITE}/redaktion`,
      'Use the password that you already have for this address, for example in Fulcrum.',
      `If you cannot get in, write to Torgny at ${MAILBOX} and we will help you.`,
      `How it works, in four short films and a guide (in Swedish): ${SITE}/skribenter`,
      `The terms for contributors: ${SITE}/skribentvillkor`,
      'If you did not expect this e-mail, you can ignore it.',
    ],
    newPassword: 'Choose a new password',
    forgotten: (link) => [
      'Hello,',
      'Somebody has asked for a new password to Torgny for this address. Choose it here:',
      link,
      'The link works for one hour and can be used once.',
      'If you use the same address in Fulcrum, the password applies there too. You will be signed out on all other devices within an hour.',
      'Was it not you? Then you can ignore this e-mail. Nothing is changed until the link is used.',
    ],
  },
};

const mailTo = (email: string, subject: string, paragraphs: string[]): Mail => ({
  from: MAIL_FROM,
  to: [email],
  subject,
  text: paragraphs.join('\n\n'),
  reply_to: MAILBOX,
});

interface Invited {
  mail: 'link' | 'sign_in';
  name: string;
  email: string;
  language: Language;
}

export function invitationMail({ mail, name, email, language }: Invited, code: string): Mail {
  const { invited, link, signIn } = WORDS[language];
  return mailTo(email, invited, mail === 'link' ? link(name, linkWith(code)) : signIn(name));
}

export function newPasswordMail(
  { email, language }: { email: string; language: Language },
  code: string,
): Mail {
  const { newPassword, forgotten } = WORDS[language];
  return mailTo(email, newPassword, forgotten(linkWith(code)));
}
