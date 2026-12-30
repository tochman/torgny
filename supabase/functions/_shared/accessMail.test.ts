import { describe, expect, it } from 'vitest';
import { invitationMail } from './accessMail';

const CODE = 'k'.repeat(43);
const invitation = (language: 'sv' | 'en') =>
  invitationMail({ name: 'Karin Holm', email: 'karin@example.org', language }, CODE);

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
    expect(mail).toMatchObject({
      from: 'Torgny <torgny-magasin@inbox.auctum.se>',
      to: ['karin@example.org'],
      reply_to: 'torgny-magasin@auctum.se',
      subject,
    });
    for (const word of words) expect(mail.text).toContain(word);
    expect(mail.text).toContain('Fulcrum');
    expect(mail.text).toContain('https://torgnymagasin.se/skribentvillkor');
  });

  it('has the link on a line of its own, with the code where no server sees it (NFR1.10)', () => {
    expect(invitation('sv').text.split('\n')).toContain(
      `https://torgnymagasin.se/redaktion/losenord#kod=${CODE}`,
    );
  });
});
