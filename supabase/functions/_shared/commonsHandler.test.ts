// The function `commons-images` with a database, a network and a storage of our own.
import { describe, expect, it, vi } from 'vitest';
import { type CommonsSurroundings, handleCommonsRequest, toWanted } from './commonsHandler';
import { IMAGE_MODEL } from './imageHelp';

const EDITOR = 'editor-1';
const FILE = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/A.jpg/1600px-A.jpg';
const ARTICLE = '0d2b6f0a-1111-4111-8111-111111111111';

function info(licence = 'CC BY-SA 4.0', mime = 'image/jpeg') {
  return {
    query: {
      pages: [
        {
          title: 'File:A.jpg',
          index: 1,
          imageinfo: [
            {
              mime,
              thumburl: FILE,
              extmetadata: {
                Artist: { value: 'Anna Ek' },
                LicenseShortName: { value: licence },
                ImageDescription: { value: 'Riksdagshuset' },
              },
            },
          ],
        },
      ],
    },
  };
}

function network(fileType = 'image/jpeg', licence?: string) {
  return vi.fn<typeof fetch>((address) =>
    Promise.resolve(
      String(address).startsWith('https://commons.wikimedia.org/')
        ? Response.json(info(licence, fileType))
        : new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': fileType } }),
    ),
  );
}

function around(overrides: Partial<CommonsSurroundings> = {}): CommonsSurroundings {
  return {
    signedIn: vi.fn((token: string) => Promise.resolve(token === 'good' ? EDITOR : null)),
    repository: {
      caller: vi.fn((editor: string) =>
        Promise.resolve(
          editor === EDITOR
            ? { article: { headline: 'Riksdagen röstar', standfirst: null, language: 'sv' } }
            : null,
        ),
      ),
      budget: () => ({
        start: () => Promise.resolve({ outcome: 'started' as const, id: 'run-1' }),
        finish: () => Promise.resolve(),
      }),
    },
    fetch: network(),
    helper: () => ({
      model: IMAGE_MODEL,
      ask: () =>
        Promise.resolve({
          ok: true as const,
          text: 'Riksdagshuset',
          usage: { inputTokens: 1, outputTokens: 1, costUsd: 0 },
        }),
    }),
    store: vi.fn(() =>
      Promise.resolve('https://exempel.supabase.co/storage/v1/object/public/images/x.jpg'),
    ),
    log: { info: vi.fn(), error: vi.fn() },
    ...overrides,
  };
}

const request = (body: unknown, token = 'good') =>
  new Request('https://example.org/functions/v1/commons-images', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

const ask = async (body: unknown, surroundings = around(), token?: string) => {
  const response = await handleCommonsRequest(request(body, token), surroundings);
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
};

describe('who may call it (NFR1)', () => {
  it('refuses a caller who is not signed in, before anything else', async () => {
    const surroundings = around();
    expect(await ask({ action: 'search', words: 'a' }, surroundings, 'bad')).toEqual({
      status: 401,
      body: { error: 'refused' },
    });
    expect(surroundings.fetch).not.toHaveBeenCalled();
  });

  it('refuses a signed-in person who is not an editor', async () => {
    const surroundings = around({ signedIn: () => Promise.resolve('someone-else') });
    expect((await ask({ action: 'search', words: 'a' }, surroundings)).status).toBe(403);
    expect(surroundings.fetch).not.toHaveBeenCalled();
  });

  it('refuses a request that is not one of the three', async () => {
    expect((await ask({ action: 'delete' })).status).toBe(400);
    expect(toWanted('{"action": "search", "words": "a", "offset": -1}')).toBeNull();
    expect(toWanted('{"action": "pick", "title": "A\\u0000"}')).toBeNull();
    expect(toWanted('{"action": "suggest", "articleId": "1"}')).toBeNull();
    expect(toWanted('not JSON')).toBeNull();
  });
});

describe('search (FR1)', () => {
  it('gives the results and where more start', async () => {
    const { body } = await ask({ action: 'search', words: 'riksdagen', offset: 12 });
    expect(body.outcome).toBe('found');
    expect(body.results).toHaveLength(1);
  });

  it('says when Commons is busy (FR5.1)', async () => {
    const busy = () => Promise.resolve(new Response('fault', { status: 503 }));
    expect((await ask({ action: 'search', words: 'a' }, around({ fetch: busy }))).body).toEqual({
      outcome: 'busy',
    });
  });
});

describe('pick (FR2.1, FR3.1, FR4.2)', () => {
  it('copies the file into storage and gives its address, credit, Commons page and alt text', async () => {
    const surroundings = around();
    const { body } = await ask({ action: 'pick', title: 'A.jpg', language: 'sv' }, surroundings);
    expect(body).toEqual({
      outcome: 'picked',
      url: 'https://exempel.supabase.co/storage/v1/object/public/images/x.jpg',
      credit: 'Foto: Anna Ek, CC BY-SA 4.0, via Wikimedia Commons',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:A.jpg',
      alt: 'Riksdagshuset',
      noHelp: null,
    });
    expect(surroundings.store).toHaveBeenCalledWith(new Uint8Array([1, 2, 3]), 'image/jpeg');
  });

  it('gives a PNG back for the tool to draw again, and stores nothing itself', async () => {
    const surroundings = around({ fetch: network('image/png') });
    const { body } = await ask({ action: 'pick', title: 'A.png' }, surroundings);
    expect(body).toMatchObject({ outcome: 'picked', png: 'AQID' });
    expect(surroundings.store).not.toHaveBeenCalled();
  });

  it('never stores a file whose licence is not free, whatever the tool says', async () => {
    const surroundings = around({ fetch: network('image/jpeg', 'CC BY-NC 4.0') });
    expect((await ask({ action: 'pick', title: 'A.jpg' }, surroundings)).body).toEqual({
      outcome: 'not_free',
    });
    expect(surroundings.store).not.toHaveBeenCalled();
  });

  it('says when storing failed (FR5.2)', async () => {
    const surroundings = around({ store: () => Promise.reject(new Error('storage error 413')) });
    expect((await ask({ action: 'pick', title: 'A.jpg' }, surroundings)).body).toEqual({
      outcome: 'not_stored',
    });
  });

  it('leaves the alt text to the editor when there is no AI help (FR4.4)', async () => {
    const { body } = await ask({ action: 'pick', title: 'A.jpg' }, around({ helper: () => null }));
    expect(body).toMatchObject({ outcome: 'picked', alt: null, noHelp: 'not_set_up' });
  });
});

describe('suggest (FR4.1)', () => {
  it('gives search words from the article', async () => {
    const surroundings = around();
    expect((await ask({ action: 'suggest', articleId: ARTICLE }, surroundings)).body).toEqual({
      outcome: 'suggested',
      words: ['Riksdagshuset'],
    });
    expect(surroundings.repository.caller).toHaveBeenCalledWith(EDITOR, ARTICLE);
  });

  it('gives no help for an article that is not saved yet', async () => {
    const surroundings = around();
    vi.mocked(surroundings.repository.caller).mockResolvedValue({ article: null });
    expect((await ask({ action: 'suggest', articleId: ARTICLE }, surroundings)).body).toEqual({
      outcome: 'no_help',
      reason: 'ai_failed',
    });
  });
});

it('answers 500 when the database has a fault, and logs no more than its code', async () => {
  const surroundings = around();
  vi.mocked(surroundings.repository.caller).mockRejectedValue(new Error('database error 08006'));
  expect((await ask({ action: 'search', words: 'a' }, surroundings)).status).toBe(500);
  expect(surroundings.log.error).toHaveBeenCalledWith('request failed: database error 08006');
});
