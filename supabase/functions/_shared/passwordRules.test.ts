import { describe, expect, it } from 'vitest';
import { passwordProblem } from './passwordRules';

describe('what a password has to be (US-0201 BR2.3)', () => {
  it.each([
    ['', 'too_short'],
    ['x'.repeat(11), 'too_short'],
    ['x'.repeat(12), null],
    ['ett långt lösenord', null],
    ['x'.repeat(72), null],
    ['x'.repeat(73), 'too_long'],
    // Two bytes each: 36 of them is the limit.
    ['å'.repeat(36), null],
    ['ö'.repeat(37), 'too_long'],
    // One character each, however many bytes.
    ['👋'.repeat(11), 'too_short'],
    ['👋'.repeat(12), null],
  ])('"%s": %s', (password, problem) => expect(passwordProblem(password)).toBe(problem));
});
