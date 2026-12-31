import { Blob as NodeBlob } from 'node:buffer';
import { describe, expect, it, vi } from 'vitest';
import { handlePicturesRequest, type PicturesRepository } from './picturesHandler';

/** The test browser's own Blob is not one that Node's Response can read. */
const file = (content: string, type?: string) =>
  new NodeBlob([content], { type }) as unknown as Blob;

const TEXT = 'b9000000-0000-4000-8000-000000000001';
const PICTURE = 'e9000000-0000-4000-8000-000000000001';
const ADDRESS = `https://project.supabase.co/pictures/${TEXT}/${PICTURE}`;

function setUp(overrides: Partial<PicturesRepository> = {}) {
  const repository = {
    isPublic: vi.fn(async () => true),
    file: vi.fn(async (): Promise<Blob | null> => file('pixels')),
    // As an older database answers, without the field for the open storage.
    begin: vi.fn<PicturesRepository['begin']>(async () => ({
      run: 7,
      names: ['a/b.jpg', 'a/c.jpg'],
    })),
    remove: vi.fn(async (names: string[]) => names.length),
    removeImages: vi.fn(async (names: string[]) => names.length),
    finish: vi.fn(async () => undefined),
    late: vi.fn(async () => false),
    ...overrides,
  };
  const log = { info: vi.fn(), error: vi.fn() };
  const ask = (address: string, init?: RequestInit) =>
    handlePicturesRequest(new Request(address, init), { repository, log });
  const post = (body: string) =>
    ask('https://project.supabase.co/pictures', { method: 'POST', body });
  const logged = () => JSON.stringify([log.info.mock.calls, log.error.mock.calls]);
  return { repository, log, ask, post, logged };
}

const REFUSED = {
  'cache-control': 'no-store',
  'content-security-policy': "default-src 'none'; sandbox",
  'netlify-cdn-cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};
const headersOf = (response: Response) => Object.fromEntries(response.headers.entries());

describe('pictures: showing', () => {
  it.each([
    ['jpg', 'image/jpeg'],
    ['webp', 'image/webp'],
  ])('shows a public .%s with exactly the headers it should have', async (ending, type) => {
    const { ask, repository } = setUp();
    const { response, work } = await ask(`${ADDRESS}.${ending}?forceFunctionRegion=eu-central-1`);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('pixels');
    expect(headersOf(response)).toEqual({
      ...REFUSED,
      'cache-control': 'public, max-age=180',
      'content-type': type,
      'netlify-cdn-cache-control': 'public, max-age=120',
      'x-torgny-pictures': 'shown',
    });
    expect(work).toBeUndefined();
    expect(repository.isPublic).toHaveBeenCalledWith(TEXT, `${PICTURE}.${ending}`);
    expect(repository.file).toHaveBeenCalledWith(TEXT, `${PICTURE}.${ending}`);
  });

  it('never says that a file is a web page, whatever is in it (NFR1.41)', async () => {
    const { ask } = setUp({
      file: async () => file('<script>alert(1)</script>', 'text/html'),
    });
    const { response } = await ask(`${ADDRESS}.jpg`);
    expect(response.headers.get('content-type')).toBe('image/jpeg');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('refuses everything in the same way (NFR1.42)', async () => {
    const answers = await Promise.all([
      setUp({ isPublic: async () => false }).ask(`${ADDRESS}.jpg`),
      setUp({ file: async () => null }).ask(`${ADDRESS}.jpg`),
      setUp().ask(`${ADDRESS}.svg`),
      setUp().ask(`${ADDRESS.toUpperCase()}.jpg`),
      setUp().ask('https://project.supabase.co/pictures/finns-inte'),
      setUp().ask('https://project.supabase.co/pictures'),
      setUp().ask(`${ADDRESS}.jpg/`),
      setUp().ask(`${ADDRESS}.jpg`, { method: 'DELETE' }),
    ]);
    for (const { response } of answers) {
      expect(response.status).toBe(404);
      expect(await response.text()).toBe('');
      expect(headersOf(response)).toEqual({ ...REFUSED, 'x-torgny-pictures': 'none' });
    }
  });

  it('does not fetch a file before it knows that it is public, or for a name of another form', async () => {
    const closed = setUp({ isPublic: vi.fn(async () => false) });
    await closed.ask(`${ADDRESS}.jpg`);
    expect(closed.repository.file).not.toHaveBeenCalled();
    const odd = setUp();
    await odd.ask(`https://project.supabase.co/pictures/${TEXT}/..%2F${PICTURE}.jpg`);
    expect(odd.repository.isPublic).not.toHaveBeenCalled();
  });

  it.each(['isPublic', 'file'] as const)('says that a fault is a fault: %s', async (name) => {
    const { ask, log, logged } = setUp({
      [name]: async () => {
        throw new Error('database error 57014');
      },
    });
    const { response } = await ask(`${ADDRESS}.jpg`);
    expect(response.status).toBe(502);
    expect(await response.text()).toBe('');
    expect(headersOf(response)).toEqual({ ...REFUSED, 'x-torgny-pictures': 'failed' });
    expect(log.error).toHaveBeenCalledWith('request failed: database error 57014');
    expect(logged()).not.toContain(TEXT);
    expect(logged()).not.toContain(PICTURE);
  });
});

describe('pictures: cleaning', () => {
  it('answers at once, and then deletes and records (BR6.5)', async () => {
    const { post, repository, log, logged } = setUp();
    const { response, work } = await post('{"action":"clean"}');
    expect(response.status).toBe(202);
    expect(repository.begin).not.toHaveBeenCalled();
    await work?.();
    expect(repository.remove).toHaveBeenCalledWith(['a/b.jpg', 'a/c.jpg']);
    expect(repository.finish).toHaveBeenCalledWith(7, 2);
    expect(log.info).toHaveBeenCalledWith('cleaned: 2 files');
    expect(logged()).not.toContain('a/b.jpg');
    expect(repository.removeImages).not.toHaveBeenCalled();
  });

  it('deletes in both storages, each its own files, and counts them together (after BR5.3, NFR7.92)', async () => {
    const { post, repository } = setUp({
      begin: async () => ({ run: 9, names: ['a/b.jpg'], images: ['c.jpg', 'd.webp'] }),
    });
    await (await post('{"action":"clean"}')).work?.();
    expect(repository.remove).toHaveBeenCalledExactlyOnceWith(['a/b.jpg']);
    expect(repository.removeImages).toHaveBeenCalledExactlyOnceWith(['c.jpg', 'd.webp']);
    expect(repository.finish).toHaveBeenCalledExactlyOnceWith(9, 3);
  });

  it('does not record a cleaning where the open storage failed', async () => {
    const { post, repository } = setUp({
      begin: async () => ({ run: 9, names: [], images: ['c.jpg'] }),
      removeImages: async () => {
        throw new Error('storage error 500');
      },
    });
    await (await post('{"action":"clean"}')).work?.();
    expect(repository.finish).not.toHaveBeenCalled();
  });

  it('does nothing when none is due', async () => {
    const { post, repository } = setUp({ begin: async () => null });
    await (await post('{"action":"clean"}')).work?.();
    expect(repository.remove).not.toHaveBeenCalled();
    expect(repository.finish).not.toHaveBeenCalled();
  });

  it('records a night without files as done, without calling the storage', async () => {
    const { post, repository } = setUp({ begin: async () => ({ run: 8, names: [] }) });
    await (await post('{"action":"clean"}')).work?.();
    expect(repository.remove).not.toHaveBeenCalled();
    expect(repository.finish).toHaveBeenCalledWith(8, 0);
  });

  it('does not record a cleaning that failed', async () => {
    const { post, repository, log } = setUp({
      remove: async () => {
        throw new Error('storage error 500');
      },
    });
    await expect((await post('{"action":"clean"}')).work?.()).resolves.toBeUndefined();
    expect(repository.finish).not.toHaveBeenCalled();
    expect(log.error).toHaveBeenCalledWith('the cleaning failed: storage error 500');
  });

  it.each([true, false])('says whether the cleaning is late: %s', async (late) => {
    const { response } = await setUp({ late: async () => late }).post('{"action":"late"}');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ late });
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it.each([
    '',
    '{}',
    'null',
    '{"action":"delete"}',
    `{"action":"clean","x":"${'x'.repeat(2000)}"}`,
  ])('refuses any other question', async (body) => {
    const { response, work } = await setUp().post(body);
    expect(response.status).toBe(400);
    expect(work).toBeUndefined();
  });
});
