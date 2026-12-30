// The way of a contributor against a real local Supabase (US-0201). Run by `npm run test:integration`
// after `supabase start`, in the "Database tests" job in CI. The accounts exist only in that temporary
// database and get random passwords.
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { type SupabaseClient, createClient } from '@supabase/supabase-js';
import { beforeAll, describe, expect, it } from 'vitest';

/** The addresses and keys of the running local Supabase. */
function localSupabase() {
  const output = execFileSync('supabase', ['status', '-o', 'env'], { encoding: 'utf8' });
  const values = new Map(
    [...output.matchAll(/^(\w+)="?([^"\n]*)"?$/gm)].map(([, name, value]) => [name, value]),
  );
  const read = (...names: string[]): string => {
    const value = names.map((name) => values.get(name)).find(Boolean);
    if (!value) throw new Error(`\`supabase status\` did not give ${names.join(' or ')}`);
    return value;
  };
  return {
    url: read('API_URL'),
    publicKey: read('ANON_KEY', 'PUBLISHABLE_KEY'),
    adminKey: read('SERVICE_ROLE_KEY', 'SECRET_KEY'),
    database: read('DB_URL'),
  };
}

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };
const person = () => ({ email: `${randomUUID()}@example.org`, password: randomUUID() });

describe('an account for a contributor, with a real Supabase', () => {
  let admin: SupabaseClient;
  let visitor: SupabaseClient;

  beforeAll(() => {
    const local = localSupabase();
    admin = createClient(local.url, local.adminKey, noSession);
    visitor = createClient(local.url, local.publicKey, noSession);
  });

  it('is made by the server and can be used while open sign-up is closed (ADR-003)', async () => {
    // Nobody can register on their own.
    expect((await visitor.auth.signUp(person())).error?.code).toBe('signup_disabled');

    const contributor = person();
    const mark = { torgny_contributor: randomUUID() };
    const made = await admin.auth.admin.createUser({
      ...contributor,
      email_confirm: true,
      app_metadata: mark,
    });
    expect(made.error).toBeNull();
    expect(made.data.user?.app_metadata).toMatchObject(mark);

    const signedIn = await visitor.auth.signInWithPassword(contributor);
    expect(signedIn.error).toBeNull();
    expect(signedIn.data.user?.id).toBe(made.data.user?.id);

    // The person cannot change the mark themselves (BR2.6).
    await visitor.auth.updateUser({ data: { torgny_contributor: randomUUID() } });
    const after = await admin.auth.admin.getUserById(made.data.user?.id ?? '');
    expect(after.data.user?.app_metadata).toMatchObject(mark);
  });
});
