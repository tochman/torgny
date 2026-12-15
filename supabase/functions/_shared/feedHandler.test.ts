import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FeedAnalysis } from './feedFormat';
import {
  type FailureReason,
  type FeedRepository,
  type FeedSurroundings,
  type KnownAnalysis,
  handleFeedRequest,
  secretName,
} from './feedHandler';
import { createFeedRepository } from './feedRepository';

const NOW = Date.parse('2026-12-15T12:00:00Z');
const FEED = 'https://monitor.example.org/feed/v1';
const ID = '2026-12-15-testanalys';
const V1 = '1'.repeat(16);
const V2 = '2'.repeat(16);
const READ_KEY = 'ab'.repeat(32);
const SECRET = crypto.randomUUID() + crypto.randomUUID();
const OTHER_SECRET = crypto.randomUUID() + crypto.randomUUID();

/** An analysis's file as the source publishes it. */
function file(id: string, version: string, changes: Record<string, unknown> = {}) {
  return {
    schemaVersion: 1,
    id,
    version,
    status: 'published',
    type: 'interpellations',
    publishedOn: '2026-12-15',
    changedOn: '2026-12-15',
    covers: null,
    aiGenerated: true,
    languages: {
      sv: { title: 'T', summary: 'S', pageUrl: 'https://x.se/a', body: 'HEMLIG TEXT' },
      en: null,
    },
    documents: [],
    evidence: { status: 'not-available' },
    changes: [],
    ...changes,
  };
}
const withoutText = { languages: { sv: null, en: null } };

/** Signs as the description of the feed says. Torgny's own code is not used here. */
async function sign(secret: string, timestamp: string, body: string): Promise<string> {
  const bytes = (text: string) => new TextEncoder().encode(text);
  const algorithm = { name: 'HMAC', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('raw', bytes(secret), algorithm, false, ['sign']);
  const mark = await crypto.subtle.sign('HMAC', key, bytes(`${timestamp}.${body}`));
  return `sha256=${[...new Uint8Array(mark)].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

interface Sent {
  source?: string;
  secret?: string;
  /** Seconds from now. */
  late?: number;
  body?: string;
  headers?: Record<string, string>;
}

/** What a source sends. */
async function notify({
  source = 'monitor',
  secret = SECRET,
  late = 0,
  body = JSON.stringify({ event: 'published', id: ID, version: V1 }),
  headers = {},
}: Sent = {}): Promise<Request> {
  const timestamp = String(NOW / 1000 + late);
  return new Request('https://torgny.example.org/feed', {
    method: 'POST',
    body,
    headers: {
      'X-Feed-Source': source,
      'X-Feed-Timestamp': timestamp,
      'X-Feed-Signature': await sign(secret, timestamp, body),
      ...headers,
    },
  });
}

const hourlyCall = (key = READ_KEY) =>
  new Request('https://torgny.example.org/feed', {
    method: 'POST',
    body: '{}',
    headers: { 'X-Feed-Read-Key': key },
  });

let files: Record<string, () => Response | Promise<Response>>;
let secrets: Record<string, string>;
let known: KnownAnalysis[];
let failed: string[];
let failures: Map<string, [FailureReason, string | undefined]>;
let stored: FeedAnalysis[];
let logged: string[];
let repository: { [K in keyof FeedRepository]: ReturnType<typeof vi.fn<FeedRepository[K]>> };
let fetchFile: ReturnType<typeof vi.fn<FeedSurroundings['fetch']>>;

const serve = (path: string, content: unknown) => {
  files[path] = () => Response.json(content);
};
const serveIndex = (...articles: Record<string, unknown>[]) =>
  serve(`${FEED}/index.json`, {
    schemaVersion: 1,
    articles: articles.map((article) => ({
      status: 'published',
      version: V1,
      hasBody: { sv: true, en: false },
      ...article,
    })),
  });

async function send(request: Request) {
  const answer = await handleFeedRequest(request, {
    repository,
    secret: (name) => secrets[name],
    fetch: fetchFile,
    now: () => NOW,
    log: { info: (message) => logged.push(message), error: (message) => logged.push(message) },
  });
  return {
    status: answer.response.status,
    body: (await answer.response.json()) as unknown,
    work: answer.work,
  };
}
/** Sends a request and does what is left to do after the answer. */
async function sendAndFinish(request: Request) {
  const answer = await send(request);
  await answer.work?.();
  return answer;
}

const databaseCalls = () =>
  Object.values(repository).reduce((sum, each) => sum + each.mock.calls.length, 0);
const fetched = () => fetchFile.mock.calls.map(([address]) => address);

beforeEach(() => {
  files = {};
  secrets = { FEED_SECRET_MONITOR: SECRET };
  known = [];
  failed = [];
  failures = new Map();
  stored = [];
  logged = [];
  fetchFile = vi.fn<FeedSurroundings['fetch']>(async (address) => {
    const serveFile = files[address];
    return serveFile ? serveFile() : new Response('not found', { status: 404 });
  });
  repository = {
    sources: vi.fn(async () => [{ id: 'monitor', feedUrl: FEED }]),
    known: vi.fn(async () => ({ analyses: known, failed })),
    store: vi.fn(async (_source: string, analysis: FeedAnalysis) => {
      stored.push(analysis);
    }),
    recordFailure: vi.fn(
      async (_source: string, id: string, reason: FailureReason, detail?: string) => {
        failures.set(id, [reason, detail]);
      },
    ),
    recordRead: vi.fn(async () => undefined),
    recordFailedRead: vi.fn(async () => undefined),
    isReadKey: vi.fn(async (key: string) => key === READ_KEY),
  };
  serve(`${FEED}/articles/${ID}.json`, file(ID, V1));
});

describe('a notification (FR1)', () => {
  it('is answered first, and the analysis is fetched and stored afterwards (FR1.1, NFR4)', async () => {
    const { status, body, work } = await send(await notify());
    expect({ status, body }).toEqual({ status: 202, body: { status: 'accepted' } });
    expect(fetched()).toEqual([]);
    expect(databaseCalls()).toBe(0);

    await work?.();
    expect(fetched()).toEqual([`${FEED}/articles/${ID}.json`]);
    expect(stored).toMatchObject([{ id: ID, version: V1, languages: { en: null } }]);
  });

  const cases: [string, () => Promise<Request>][] = [
    ['an unsigned one', async () => new Request('https://t.example.org', { method: 'POST' })],
    ['a wrong signature', () => notify({ secret: OTHER_SECRET })],
    [
      'a body that was changed on the way',
      async () =>
        new Request('https://t.example.org', {
          method: 'POST',
          headers: (await notify()).headers,
          body: JSON.stringify({ event: 'withdrawn', id: ID, version: V1 }),
        }),
    ],
    [
      'a time that was changed on the way',
      () => notify({ headers: { 'X-Feed-Timestamp': String(NOW / 1000 + 1) } }),
    ],
    ['an unknown source', () => notify({ source: 'stranger' })],
    ['a source that is no name', () => notify({ source: '../monitor' })],
    ['a time more than five minutes ago', () => notify({ late: -301 })],
    ['a time more than five minutes ahead', () => notify({ late: 301 })],
    ['a body of more than 2 kB', () => notify({ body: `{"event":"${'x'.repeat(2_000)}"}` })],
    [
      'anything but a POST',
      async () => new Request('https://t.example.org', { headers: (await notify()).headers }),
    ],
  ];
  it.each(cases)(
    'refuses %s with the same answer, and does nothing (FR1.2, FR1.3)',
    async (_, request) => {
      const { status, body, work } = await send(await request());
      expect({ status, body }).toEqual({ status: 401, body: { error: 'refused' } });
      expect(work).toBeUndefined();
      expect(databaseCalls()).toBe(0);
      expect(fetchFile).not.toHaveBeenCalled();
    },
  );

  it('refuses a source whose secret is too short to be safe (NFR3)', async () => {
    secrets.FEED_SECRET_MONITOR = 'short';
    expect((await send(await notify({ secret: 'short' }))).status).toBe(401);
  });

  it('accepts a repeat within five minutes and changes nothing (FR1.4)', async () => {
    known = [{ id: ID, version: V1, withdrawn: false }];
    expect((await sendAndFinish(await notify({ late: -299 }))).status).toBe(202);
    expect(fetchFile).not.toHaveBeenCalled();
    expect(stored).toEqual([]);
  });

  it('stores what the feed says now, also when an old notification arrives (FR1.4)', async () => {
    known = [{ id: ID, version: V2, withdrawn: false }];
    serve(`${FEED}/articles/${ID}.json`, file(ID, V2));
    await sendAndFinish(await notify());
    expect(stored.map(({ version }) => version)).toEqual([V2]);
  });

  it.each([
    ['an unknown event', { event: 'deleted', id: ID, version: V1 }],
    ['an id that is a path', { event: 'published', id: '../../secret', version: V1 }],
    ['a version of the wrong form', { event: 'published', id: ID, version: 'latest' }],
    ['no content', null],
  ])('refuses a signed one with %s, without a fetch (FR1.5)', async (_, content) => {
    const answer = await sendAndFinish(await notify({ body: JSON.stringify(content) }));
    expect(answer).toMatchObject({ status: 400, body: { error: 'invalid' } });
    expect(fetchFile).not.toHaveBeenCalled();
    expect(databaseCalls()).toBe(0);
  });

  it('is accepted when the fetch fails, and the failure is recorded (FR2.5, NFR4)', async () => {
    files[`${FEED}/articles/${ID}.json`] = () => Promise.reject(new TypeError('no connection'));
    expect((await sendAndFinish(await notify())).status).toBe(202);
    expect([...failures]).toEqual([[ID, ['unreachable', undefined]]]);
  });

  it('never leaves an error behind when the database cannot be reached', async () => {
    repository.sources.mockRejectedValue(new Error('database error 08006'));
    expect((await sendAndFinish(await notify())).status).toBe(202);
    expect(logged.join()).toContain('database error 08006');
  });
});

describe('fetching (FR2, NFR2)', () => {
  it('follows no redirects, and gives up after ten seconds', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    await sendAndFinish(await notify());
    const options = fetchFile.mock.calls[0]?.[1];
    expect(options?.redirect).toBe('manual');
    expect(timeout).toHaveBeenCalledWith(10_000);
    expect(options?.signal).toBe(timeout.mock.results[0]?.value);
    timeout.mockRestore();
  });

  const address = 'https://elsewhere.example.org/';
  const problems: [string, () => Response | Promise<Response>, FailureReason, string?][] = [
    [
      'a redirect',
      () => new Response(null, { status: 302, headers: { Location: address } }),
      'status',
      '302',
    ],
    ['a missing file', () => new Response('', { status: 404 }), 'status', '404'],
    ['a file of more than 2 MB', () => new Response('x'.repeat(2_000_001)), 'too_large'],
    ['something that is not JSON', () => new Response('<html>'), 'format', 'json'],
    [
      'another format',
      () => Response.json(file(ID, V1, { type: null, feed: address })),
      'format',
      'type',
    ],
    ['another analysis', () => Response.json(file('2026-12-15-other', V1)), 'wrong_id'],
    [
      'no answer in time',
      () => Promise.reject(new DOMException('late', 'TimeoutError')),
      'unreachable',
      'timeout',
    ],
  ];
  it.each(problems)(
    'records %s as failed, and stores nothing (FR2.1, FR2.4, FR2.5)',
    async (_, serveFile, reason, detail) => {
      files[`${FEED}/articles/${ID}.json`] = serveFile;
      await sendAndFinish(await notify());
      expect([...failures]).toEqual([[ID, [reason, detail]]]);
      expect(stored).toEqual([]);
      // Only the configured address, whatever the answer says.
      expect(fetched()).toEqual([`${FEED}/articles/${ID}.json`]);
    },
  );

  it('logs the source, the id and the reason, and nothing secret (NFR3)', async () => {
    await sendAndFinish(await notify());
    repository.store.mockRejectedValue(new Error('database error 23514'));
    await sendAndFinish(await notify());
    const request = await notify({ secret: OTHER_SECRET });
    const signature = request.headers.get('X-Feed-Signature') ?? 'none';
    await send(request);
    await send(hourlyCall());
    const log = logged.join('\n');
    expect(log).toContain(`monitor ${ID}: not_stored (database error 23514)`);
    for (const secret of [SECRET, OTHER_SECRET, READ_KEY, signature, signature.slice(7), 'HEMLIG'])
      expect(log).not.toContain(secret);
  });
});

describe('the hourly read (FR2.2)', () => {
  it.each(['', 'wrong', 'cd'.repeat(32)])('is refused with the key "%s"', async (key) => {
    expect(await send(hourlyCall(key))).toMatchObject({ status: 401, body: { error: 'refused' } });
    expect(repository.sources).not.toHaveBeenCalled();
    expect(fetchFile).not.toHaveBeenCalled();
  });

  it('fetches every version that Torgny does not have, and only those', async () => {
    known = [
      { id: 'same', version: V1, withdrawn: false },
      { id: 'changed', version: V1, withdrawn: false },
      { id: 'withdrawn', version: V1, withdrawn: false },
    ];
    serveIndex(
      { id: ID },
      { id: 'same' },
      { id: 'changed', version: V2 },
      { id: 'withdrawn', version: V2, status: 'withdrawn', hasBody: { sv: false, en: false } },
      // Older ones without text, and a withdrawal of something never received, are left out (FR2.3).
      { id: 'old', hasBody: { sv: false, en: false } },
      { id: 'never', status: 'withdrawn', hasBody: { sv: false, en: false } },
    );
    serve(`${FEED}/articles/changed.json`, file('changed', V2));
    serve(
      `${FEED}/articles/withdrawn.json`,
      file('withdrawn', V2, { status: 'withdrawn', ...withoutText }),
    );

    expect((await send(hourlyCall())).status).toBe(200);
    expect(stored.map(({ id, status }) => `${id} ${status}`).sort()).toEqual([
      `${ID} published`,
      'changed published',
      'withdrawn withdrawn',
    ]);
    expect(failures.size).toBe(0);
    expect(repository.recordRead).toHaveBeenCalledWith('monitor', [ID, 'changed', 'withdrawn']);
    expect(fetched()).toHaveLength(4);
  });

  it('carries on when one analysis fails, and records what was wrong (FR2.5, FR2.6)', async () => {
    known = [{ id: 'emptied', version: V1, withdrawn: false }];
    serveIndex(
      { id: 'missing' },
      { id: 'bad', status: 'draft' },
      { id: '../../path' },
      { id: 'emptied', version: V2, hasBody: { sv: false, en: false } },
      { id: ID },
    );
    serve(`${FEED}/articles/emptied.json`, file('emptied', V2, withoutText));
    await send(hourlyCall());
    expect(stored.map(({ id }) => id)).toEqual([ID]);
    expect(Object.fromEntries(failures)).toEqual({
      missing: ['status', '404'],
      bad: ['format', 'status'],
      '#3': ['format', 'id'],
      emptied: ['no_text', undefined],
    });
  });

  it('takes 25 at a time, those that failed before last', async () => {
    const ids = Array.from({ length: 30 }, (_, place) => `a-${place}`);
    failed = ['a-1', 'a-0'];
    serveIndex(...ids.map((id) => ({ id })));
    for (const id of ids) serve(`${FEED}/articles/${id}.json`, file(id, V1));
    await send(hourlyCall());
    expect(stored).toHaveLength(25);
    expect(stored.map(({ id }) => id)).not.toContain('a-0');

    stored = [];
    serveIndex(...ids.slice(0, 26).map((id) => ({ id })));
    await send(hourlyCall());
    expect(stored.map(({ id }) => id)).toContain('a-1');
    expect(stored.map(({ id }) => id)).not.toContain('a-0');
  });

  it('records an index that cannot be read (FR2.5, FR4.5)', async () => {
    expect((await send(hourlyCall())).status).toBe(200);
    expect(repository.recordFailedRead).toHaveBeenCalledWith('monitor', 'status', '404');
    expect(repository.recordRead).not.toHaveBeenCalled();
  });
});

describe('a second source (FR7.1)', () => {
  it('needs an address and a secret, and is kept apart from the first', async () => {
    const other = 'https://other.example.org/feed';
    secrets[secretName('other-monitor')] = OTHER_SECRET;
    repository.sources.mockResolvedValue([
      { id: 'monitor', feedUrl: FEED },
      { id: 'other-monitor', feedUrl: other },
    ]);
    serve(`${other}/articles/${ID}.json`, file(ID, V1));

    const mine = { source: 'other-monitor', secret: OTHER_SECRET };
    expect((await sendAndFinish(await notify(mine))).status).toBe(202);
    expect(fetched()).toEqual([`${other}/articles/${ID}.json`]);
    expect(repository.store).toHaveBeenCalledWith(
      'other-monitor',
      expect.objectContaining({ id: ID }),
    );
    // Its secret does not open the door for the first one's name.
    expect((await send(await notify({ secret: OTHER_SECRET }))).status).toBe(401);

    // Both are read, also when one of them cannot be (FR2.6).
    serve(`${other}/index.json`, { schemaVersion: 1, articles: [] });
    await send(hourlyCall());
    expect(repository.recordFailedRead).toHaveBeenCalledWith('monitor', 'status', '404');
    expect(repository.recordRead).toHaveBeenCalledWith('other-monitor', []);
  });
});

describe("the function's database calls", () => {
  const rpc = vi.fn();
  const calls = createFeedRepository({ rpc });

  it('translates rows and arguments', async () => {
    rpc.mockResolvedValueOnce({ data: [{ id: 'monitor', feed_url: FEED }], error: null });
    expect(await calls.sources()).toEqual([{ id: 'monitor', feedUrl: FEED }]);
    rpc.mockResolvedValueOnce({ data: null, error: null });
    await calls.recordFailure('monitor', ID, 'no_text');
    expect(rpc).toHaveBeenLastCalledWith('feed_fail', {
      p_source: 'monitor',
      p_id: ID,
      p_reason: 'no_text',
      p_detail: null,
    });
    rpc.mockResolvedValueOnce({ data: null, error: null });
    expect(await calls.isReadKey(READ_KEY)).toBe(false);
  });

  it("gives an error's code, never its message, which can hold the text (NFR3)", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '23514', message: 'HEMLIG TEXT' } });
    await expect(calls.known('monitor')).rejects.toThrow(/^database error 23514$/);
  });
});
