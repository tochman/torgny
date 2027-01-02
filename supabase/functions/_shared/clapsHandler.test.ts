import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type ClapsRepository,
  type ClapsSurroundings,
  countedAddress,
  handleClapsRequest,
} from './clapsHandler';
import { createClapsRepository } from './clapsRepository';

const ARTICLE = 'b7000000-0000-4000-8000-000000000001';
const CODE = 'd7000000-0000-4000-8000-000000000001';
const ADDRESS = '203.0.113.7';
const SAVING = { action: 'save', article: ARTICLE, code: CODE, claps: 7 };

let repository: { [K in keyof ClapsRepository]: ReturnType<typeof vi.fn<ClapsRepository[K]>> };
let around: ClapsSurroundings;
let logged: string[];

async function ask(
  body: unknown,
  headers: Record<string, string> = { 'CF-Connecting-IP': ADDRESS },
  method = 'POST',
) {
  const request = new Request('https://torgny.example.org/claps', {
    method,
    headers,
    ...(method === 'POST' && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
  });
  const response = await handleClapsRequest(request, around);
  return [response.status, (await response.json()) as unknown];
}
const databaseCalls = () =>
  Object.values(repository).reduce((sum, call) => sum + call.mock.calls.length, 0);
const hashOf = async (address: string) => {
  repository.save.mockClear();
  await ask(SAVING, { 'CF-Connecting-IP': address });
  return repository.save.mock.calls[0]?.[3];
};

beforeEach(() => {
  logged = [];
  repository = {
    get: vi.fn<ClapsRepository['get']>(async () => ({ outcome: 'open', total: 12 })),
    save: vi.fn<ClapsRepository['save']>(async () => ({ outcome: 'saved', claps: 7, total: 19 })),
    takeBack: vi.fn<ClapsRepository['takeBack']>(async () => ({
      outcome: 'taken_back',
      total: 12,
    })),
  };
  around = {
    repository,
    key: () => 'NYCKELN',
    log: { error: (message) => logged.push(message) },
  };
});

describe('the function claps (US-0311)', () => {
  it('FR2.1, FR1.1, FR1.4: gives the total, saves claps and takes them back', async () => {
    expect(await ask({ action: 'get', article: ARTICLE })).toEqual([
      200,
      { outcome: 'open', total: 12 },
    ]);
    expect(await ask(SAVING)).toEqual([200, { outcome: 'saved', claps: 7, total: 19 }]);
    expect(await ask({ action: 'take_back', article: ARTICLE, code: CODE })).toEqual([
      200,
      { outcome: 'taken_back', total: 12 },
    ]);
    expect(repository.get).toHaveBeenCalledExactlyOnceWith(ARTICLE);
    expect(repository.save).toHaveBeenCalledExactlyOnceWith(
      ARTICLE,
      CODE,
      7,
      // printf 203.0.113.7 | openssl dgst -sha256 -hmac NYCKELN
      '190050c18c86e0eff1007e2a254ad00a3295f1c8a60705020c0cd04701d10e71',
    );
    expect(repository.takeBack).toHaveBeenCalledExactlyOnceWith(ARTICLE, CODE);
    expect(logged).toEqual([]);
  });

  it.each([
    ['no claps', { ...SAVING, claps: 0 }],
    ['51 claps', { ...SAVING, claps: 51 }],
    ['half a clap', { ...SAVING, claps: 1.5 }],
    ['claps as text', { ...SAVING, claps: '7' }],
    ['a code that is not an id', { ...SAVING, code: 'anna' }],
    ['no code', { action: 'take_back', article: ARTICLE }],
    ['an article that is not an id', { action: 'get', article: 'varmen' }],
    ['another action', { ...SAVING, action: 'delete' }],
    ['what is not JSON', 'klapp'],
    ['a list', '[]'],
    ['more than it reads', { ...SAVING, extra: 'x'.repeat(1_000) }],
  ])('FR1.2, NFR1: refuses %s', async (_name, body) => {
    expect(await ask(body)).toEqual([400, { error: 'invalid' }]);
    expect(databaseCalls()).toBe(0);
  });

  it('only answers POST', async () => {
    expect(await ask(null, {}, 'GET')).toEqual([405, { error: 'method' }]);
  });

  it.each(['closed', 'limit'] as const)('FR4.1, FR5.5: passes on "%s"', async (outcome) => {
    repository.save.mockResolvedValue({ outcome });
    expect(await ask(SAVING)).toEqual([200, { outcome }]);
    expect(logged).toEqual(
      outcome === 'limit' ? ['refused: the limit for an address is reached'] : [],
    );
  });

  it.each<[string, string | undefined, Record<string, string>, string]>([
    ['a key', ' ', { 'CF-Connecting-IP': ADDRESS }, 'CLAP_ADDRESS_KEY is not set'],
    [
      'an address, whatever the caller writes itself',
      'NYCKELN',
      { 'X-Forwarded-For': ADDRESS, 'X-Real-IP': ADDRESS },
      'there is no address in CF-Connecting-IP',
    ],
  ])('FR5.3, A1: accepts no claps without %s, and says so', async (_name, key, headers, why) => {
    around.key = () => key;
    expect(await ask({ action: 'status' }, headers)).toEqual([200, { ready: false }]);
    expect(logged).toEqual([]);
    expect(await ask(SAVING, headers)).toEqual([500, { error: 'internal' }]);
    expect(repository.save).not.toHaveBeenCalled();
    expect(logged).toEqual([`no claps are accepted: ${why}`]);
    // A reader can still see the total and take claps back.
    expect((await ask({ action: 'get', article: ARTICLE }, headers))[0]).toBe(200);
    expect((await ask({ action: 'take_back', article: ARTICLE, code: CODE }, headers))[0]).toBe(
      200,
    );
  });

  it('A1: says that it is ready, and saves nothing', async () => {
    expect(await ask({ action: 'status' })).toEqual([200, { ready: true }]);
    expect(databaseCalls()).toBe(0);
  });

  it('FR5.3: logs a failure without an address, a hash, a code or the database’s message', async () => {
    const rpc = vi.fn(async () => ({
      data: null,
      error: { code: '23514', message: `Failing row contains (${CODE}, ${ADDRESS})` },
    }));
    around.repository = createClapsRepository({ rpc });
    expect(await ask(SAVING)).toEqual([500, { error: 'internal' }]);
    expect(logged).toEqual(['request failed: database error 23514']);
  });

  it('asks the database with the names that its functions have', async () => {
    const rpc = vi.fn(async () => ({ data: { outcome: 'closed' }, error: null }));
    const database = createClapsRepository({ rpc });
    await database.get(ARTICLE);
    await database.save(ARTICLE, CODE, 7, 'hash');
    await database.takeBack(ARTICLE, CODE);
    expect(rpc.mock.calls).toEqual([
      ['claps_get', { p_article: ARTICLE }],
      ['claps_save', { p_article: ARTICLE, p_code: CODE, p_claps: 7, p_address_hash: 'hash' }],
      ['claps_take_back', { p_article: ARTICLE, p_code: CODE }],
    ]);
  });
});

describe('the address that claps are counted for (US-0311 FR5.3, FR5.5)', () => {
  it.each([
    ['203.0.113.7', '203.0.113.7'],
    [' 255.0.0.1 ', '255.0.0.1'],
    // The same household, however the address is written.
    ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2::/64'],
    ['2001:0DB8:0001:0002::1', '2001:db8:1:2::/64'],
    ['2001:db8::1', '2001:db8:0:0::/64'],
    ['2001:db8:0:0:1::', '2001:db8:0:0::/64'],
    ['::1', '0:0:0:0::/64'],
    // IPv4 written as IPv6.
    ['::ffff:203.0.113.7', '203.0.113.7'],
    ['::FFFF:cb00:7107', '203.0.113.7'],
    ['0:0:0:0:0:ffff:cb00:7107', '203.0.113.7'],
  ])('%s is counted as %s', (header, counted) => expect(countedAddress(header)).toBe(counted));

  it.each([
    null,
    '',
    'unknown',
    '203.0.113',
    '203.0.113.256',
    '203.0.113.7.',
    '203.0.113.7.1',
    '203.0.113.7, 198.51.100.1',
    '2001:db8::1::2',
    '2001:db8::1%eth0',
    '::1]/@[::2',
    ':',
  ])('%s is no address', (header) => expect(countedAddress(header)).toBeNull());

  it('gives one hash for a household and another for the next', async () => {
    const first = await hashOf('2001:db8:1:2::1');
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(await hashOf('2001:db8:1:2:ffff::9')).toBe(first);
    expect(await hashOf('2001:db8:1:3::1')).not.toBe(first);
  });
});
