// What a password for Torgny's tool has to be (US-0201, writing BR2.3). The page uses it to explain what is
// wrong, and the function `access` to refuse it. No Deno, Supabase or browser imports here.

export const MIN_PASSWORD_CHARACTERS = 12;
/** The account service only looks at this much of a password. å, ä and ö take two bytes each. */
const MAX_PASSWORD_BYTES = 72;

/** "too_common" is the account service's own no, also to one that is too simple. */
export type PasswordProblem = 'too_short' | 'too_long' | 'too_common';

export function passwordProblem(password: string): PasswordProblem | null {
  if ([...password].length < MIN_PASSWORD_CHARACTERS) return 'too_short';
  return new TextEncoder().encode(password).byteLength > MAX_PASSWORD_BYTES ? 'too_long' : null;
}
