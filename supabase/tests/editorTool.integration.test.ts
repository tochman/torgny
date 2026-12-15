// The editor tool's own code against a real local Supabase: sign-in, database functions and file
// storage together (NFR1, NFR9). Run by `npm run test:integration` after `supabase start`, in the
// "Database tests" job in CI. The accounts exist only in that temporary database and get random
// passwords.
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { type SupabaseClient, createClient } from '@supabase/supabase-js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  type ArticleContent,
  EMPTY_CONTENT,
  type EditorialArticle,
} from '../../src/editorial/model';
import {
  getEditorName,
  getEditorialArticle,
  listEditorialArticles,
  listEditorialContributors,
  publishArticle,
  saveArticle,
  signIn,
  signOut,
  uploadImage,
} from '../../src/resources/editorialResource';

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

type Answer<T> = { ok: true; data: T } | { ok: false; error: string };
function data<T>(answer: Answer<T>): T {
  if (!answer.ok) throw new Error(`The request failed: ${answer.error}`);
  return answer.data;
}

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };
const person = () => ({ email: `${randomUUID()}@example.org`, password: randomUUID() });
const editor = person();
const stranger = person();
const run = randomUUID().slice(0, 8);

describe('the editor tool with a real Supabase', () => {
  let visitor: SupabaseClient;
  let contributorId: string;
  let sql: (statement: string) => void;

  const content = (headline: string, slug: string): ArticleContent => ({
    ...EMPTY_CONTENT,
    headline,
    slug: `${slug}-${run}`,
    body: 'Ett **viktigt** ord.',
    language: 'sv',
    sections: ['eu'],
    contributorId,
  });

  async function save(
    id: string,
    revision: number | null,
    what: ArticleContent,
  ): Promise<EditorialArticle> {
    const outcome = data(await saveArticle({ id, revision, content: what, slugProposed: false }));
    if (outcome.outcome !== 'saved') throw new Error(`Not saved: ${outcome.outcome}`);
    return outcome.article;
  }

  /** What a reader's browser may see of an article. */
  async function seenByVisitor(id: string) {
    const { data: rows, error } = await visitor.from('articles').select('headline').eq('id', id);
    if (error) throw error;
    return rows;
  }

  beforeAll(async () => {
    const local = localSupabase();
    vi.stubEnv('VITE_SUPABASE_URL', local.url);
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', local.publicKey);
    visitor = createClient(local.url, local.publicKey, noSession);
    sql = (statement) =>
      void execFileSync('psql', [local.database, '-v', 'ON_ERROR_STOP=1', '-c', statement]);

    const admin = createClient(local.url, local.adminKey, noSession);
    for (const account of [editor, stranger]) {
      const { error } = await admin.auth.admin.createUser({ ...account, email_confirm: true });
      if (error) throw error;
    }
    sql(`select editorial.add_editor('${editor.email}', 'Test Editor')`);
  });

  it('refuses a visitor, a wrong password and somebody who signs up (FR1.1, FR1.3, FR1.5)', async () => {
    const list = await visitor.rpc('editorial_list');
    expect(list.data).toBeNull();
    expect([401, 403]).toContain(list.status);
    const file = await visitor.storage
      .from('images')
      .upload(`${randomUUID()}.webp`, new Blob(['x'], { type: 'image/webp' }));
    expect(file.error).not.toBeNull();
    expect((await visitor.auth.signUp(person())).error).not.toBeNull();
    expect(await signIn(editor.email, 'not the password')).toEqual({ ok: false, error: 'wrong' });
    expect(await listEditorialArticles()).toMatchObject({ ok: false });
  });

  it('refuses a signed-in account that is not an editor (FR1.4)', async () => {
    data(await signIn(stranger.email, stranger.password));
    expect(data(await getEditorName())).toBeNull();
    expect(await listEditorialArticles()).toEqual({ ok: false, error: 'no_access' });
    expect(await uploadImage(new Blob(['x'], { type: 'image/webp' }))).toEqual({
      ok: false,
      error: 'no_access',
    });
    await signOut();
  });

  it('lets an editor work until the access is taken away (FR1.6, FR3, FR5, FR7, FR9)', async () => {
    data(await signIn(editor.email, editor.password));
    expect(data(await getEditorName())).toBe('Test Editor');
    contributorId = data(await listEditorialContributors())[0]?.id ?? '';
    expect(contributorId).not.toBe('');

    // An uploaded image can be read by everybody.
    const address = data(await uploadImage(new Blob(['image'], { type: 'image/webp' })));
    const image = await fetch(address);
    expect(image.status).toBe(200);
    expect(image.headers.get('content-type')).toContain('image/webp');

    // A draft is not seen until it is published, and later changes not until they are.
    const id = randomUUID();
    const first = await save(id, null, content('Första', 'forsta'));
    expect(first).toMatchObject({ state: 'draft', savedBy: 'Test Editor' });
    expect(await seenByVisitor(id)).toEqual([]);
    const published = data(await publishArticle(id, first.revision, 'publish'));
    if (published.outcome !== 'done') throw new Error(`Not published: ${published.outcome}`);
    expect(await seenByVisitor(id)).toEqual([{ headline: 'Första' }]);
    const changed = await save(id, published.article.revision, content('Ändrad', 'forsta'));
    expect(changed.hasChanges).toBe(true);
    expect(await seenByVisitor(id)).toEqual([{ headline: 'Första' }]);

    // Saving over a newer version is refused.
    const old = await saveArticle({
      id,
      revision: first.revision,
      content: content('Gammal', 'forsta'),
      slugProposed: false,
    });
    expect(data(old)).toMatchObject({ outcome: 'conflict' });

    // A scheduled article becomes public by itself when its time comes.
    const later = randomUUID();
    const draft = await save(later, null, content('Senare', 'senare'));
    const time = new Date(Date.now() + 5_000).toISOString();
    expect(data(await publishArticle(later, draft.revision, 'schedule', time))).toMatchObject({
      outcome: 'done',
    });
    expect(await seenByVisitor(later)).toEqual([]);
    await vi.waitFor(
      async () => expect(await seenByVisitor(later)).toEqual([{ headline: 'Senare' }]),
      {
        timeout: 20_000,
        interval: 1_000,
      },
    );

    // Removed while still signed in: refused at the next request.
    sql(`select editorial.remove_editor('${editor.email}')`);
    const refused = { ok: false, error: 'no_access' };
    expect(await listEditorialArticles()).toEqual(refused);
    expect(await getEditorialArticle(id)).toEqual(refused);
    expect(await publishArticle(id, changed.revision, 'update')).toEqual(refused);
    expect(await uploadImage(new Blob(['x'], { type: 'image/webp' }))).toEqual(refused);
    expect(await seenByVisitor(id)).toEqual([{ headline: 'Första' }]);
    await signOut();
  });
});
