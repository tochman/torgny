import { describe, expect, it } from 'vitest';
import { invitationMail, newPasswordMail } from './accessMail';

const CODE = 'k'.repeat(43);
const LINK = `https://torgnymagasin.se/redaktion/losenord#kod=${CODE}`;
const invitation = (language: 'sv' | 'en', mail: 'link' | 'sign_in' = 'link') =>
  invitationMail({ mail, name: 'Karin Holm', email: 'karin@example.org', language }, CODE);
const FROM_TORGNY = {
  from: 'Torgny <torgny-magasin@inbox.auctum.se>',
  to: ['karin@example.org'],
  reply_to: 'torgny-magasin@auctum.se',
};

describe('the e-mail with an invitation (US-0201 BR1.9)', () => {
  it.each([
    [
      'sv',
      'Du är inbjuden att skriva för Torgny',
      ['Hej Karin Holm!', '7 dagar', 'bortse från det'],
    ],
    ['en', 'You are invited to write for Torgny', ['Hello Karin Holm,', '7 days', 'ignore it']],
  ] as const)('says what it is and how long it lasts: %s', (language, subject, words) => {
    const mail = invitation(language);
    expect(mail).toMatchObject({ ...FROM_TORGNY, subject });
    for (const word of words) expect(mail.text).toContain(word);
    expect(mail.text).toContain('Fulcrum');
    expect(mail.text).toContain('https://torgnymagasin.se/skribentvillkor');
  });

  it('has the link on a line of its own, with the code where no server sees it (NFR1.10)', () => {
    expect(invitation('sv').text.split('\n')).toContain(LINK);
  });
});

describe('the e-mail to somebody who has a password already (entry BR2.2)', () => {
  it.each([
    [
      'sv',
      [
        'Hej Karin Holm!',
        'lösenordet som du redan har',
        'Kommer du inte in, skriv till Torgny på torgny-magasin@auctum.se',
      ],
    ],
    [
      'en',
      [
        'Hello Karin Holm,',
        'password that you already have',
        'write to Torgny at torgny-magasin@auctum.se',
      ],
    ],
  ] as const)('asks the person to sign in, without a code: %s', (language, words) => {
    const mail = invitation(language, 'sign_in');
    // The same sender and subject as every invitation.
    expect(mail).toMatchObject({ ...FROM_TORGNY, subject: invitation(language).subject });
    for (const word of words) expect(mail.text).toContain(word);
    expect(mail.text.split('\n')).toContain('https://torgnymagasin.se/redaktion');
    expect(mail.text).toContain('Fulcrum');
    expect(mail.text).toContain('https://torgnymagasin.se/skribentvillkor');
    expect(mail.text).not.toContain('losenord#');
    expect(mail.text).not.toContain(CODE);
  });
});

describe('the way to the films and the guide (US-0214 FR3.2)', () => {
  it.each([
    ['sv', 'Så går det till, i fyra korta filmer och en guide', 'Villkoren för skribenter'],
    [
      'en',
      'How it works, in four short films and a guide (in Swedish)',
      'The terms for contributors',
    ],
  ] as const)('is one line before the terms in every invitation: %s', (language, guide, terms) => {
    for (const mail of ['link', 'sign_in'] as const) {
      const lines = invitation(language, mail).text.split('\n\n');
      const at = lines.indexOf(`${guide}: https://torgnymagasin.se/skribenter`);
      expect(at).toBeGreaterThan(0);
      expect(lines[at + 1]).toContain(terms);
    }
  });
});

describe('the e-mail with a new password (entry BR3.7)', () => {
  it.each([
    [
      'sv',
      'Välj ett nytt lösenord',
      ['en timme', 'en gång', 'inom en timme', 'Ingenting ändras förrän länken används'],
    ],
    [
      'en',
      'Choose a new password',
      ['one hour', 'once', 'within an hour', 'Nothing is changed until the link is used'],
    ],
  ] as const)('says what happens, and what does not: %s', (language, subject, words) => {
    const mail = newPasswordMail({ email: 'karin@example.org', language }, CODE);
    expect(mail).toMatchObject({ ...FROM_TORGNY, subject });
    for (const word of words) expect(mail.text).toContain(word);
    expect(mail.text).toContain('Fulcrum');
    expect(mail.text.split('\n')).toContain(LINK);
  });
});
