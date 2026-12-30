import { describe, expect, it } from 'vitest';
import { checkContact } from './contactMessage';

const filledIn = (changes: Record<string, unknown> = {}) => ({
  reason: 'tip',
  message: 'Hej!',
  name: 'Anna Ek',
  email: 'anna@example.se',
  language: 'sv',
  ...changes,
});
/** What is wrong, without the fields that are right. */
function problemsOf(changes: Record<string, unknown>) {
  const checked = checkContact(filledIn(changes));
  return checked.ok ? null : JSON.parse(JSON.stringify(checked.problems));
}

describe('what can be sent with the contact form (US-1013 FR3.1)', () => {
  it('is a reason and a message, with the name and address if they are given (FR1.3)', () => {
    expect(checkContact(filledIn())).toEqual({ ok: true, message: filledIn() });
    for (const left of ['', '  ', null, undefined]) {
      expect(checkContact(filledIn({ name: left, email: left }))).toEqual({
        ok: true,
        message: filledIn({ name: null, email: null }),
      });
    }
  });

  it('is without surrounding space, and with one kind of line break', () => {
    const message = ' \r\nEtt\r\nTvå\rTre\u2028Fyra\n\n\tFem 👋\n ';
    expect(
      checkContact(filledIn({ message, name: ' Anna Ek ', email: ' anna@example.se ' })),
    ).toEqual({
      ok: true,
      message: filledIn({ message: 'Ett\nTvå\nTre\nFyra\n\n\tFem 👋' }),
    });
  });

  it('is as long as the database allows, where an emoji is one character', () => {
    expect(problemsOf({ message: '👋'.repeat(5_000), name: 'å'.repeat(100) })).toBeNull();
    expect(problemsOf({ message: 'x'.repeat(5_001) })).toEqual({ message: 'message_too_long' });
    expect(problemsOf({ name: 'x'.repeat(101) })).toEqual({ name: 'name_too_long' });
    expect(problemsOf({ email: `${'x'.repeat(243)}@example.se` })).toBeNull();
    expect(problemsOf({ email: `${'x'.repeat(244)}@example.se` })).toEqual({
      email: 'email_invalid',
    });
  });

  it.each([
    ['no reason', { reason: '' }, { reason: 'reason_missing' }],
    ['an unknown reason', { reason: 'toString' }, { reason: 'reason_missing' }],
    ['no message', { message: ' \n ' }, { message: 'message_missing' }],
    ['a message that is not text', { message: ['Hej'] }, { message: 'not_allowed' }],
    ['a control character', { message: 'He\u0000j' }, { message: 'not_allowed' }],
    ['half a character', { message: 'Hej \ud83d' }, { message: 'not_allowed' }],
    ['a name on two lines', { name: 'Anna\nBcc: x@example.com' }, { name: 'not_allowed' }],
    ['a name that is not text', { name: 7 }, { name: 'not_allowed' }],
    ['another language', { language: 'de' }, { language: 'not_allowed' }],
  ])('is refused with %s', (_name, changes, problems) => {
    expect(problemsOf(changes)).toEqual(problems);
  });

  it.each([
    'anna.ek+torgny@mail.example.co.uk',
    "o'brien@example.com",
    'åsa@exempel-ö.se',
    'a@xn--exempel-c1a.se',
  ])('can have the address %s', (email) => {
    expect(problemsOf({ email })).toBeNull();
  });

  it.each([
    'anna',
    'anna@example',
    'anna@@example.se',
    '@example.se',
    'anna..ek@example.se',
    'anna@example..se',
    'anna ek@example.se',
    'a@example.se, b@example.se',
    'a@example.se;b@example.se',
    'Anna <anna@example.se>',
    '"anna"@example.se',
    'anna@example.se\nBcc: b@example.se',
    'anna\u0001@example.se',
    42,
  ])('cannot have the address %j', (email) => {
    expect(problemsOf({ email })).toEqual({ email: 'email_invalid' });
  });
});
