// The logic of the function `claps`: readers clap for an article, and take their claps back (US-0311).
// No Deno or Supabase imports: everything outside is given as a parameter, so that it can be tested
// without a network.
//
// Anybody may call it, so it checks every value strictly, and the database limits how many claps one
// address can give. The address is only used for that, and only as a hash that cannot be made without
// the secret key (FR5.3). Without a key or an address no clap is accepted: without them there would be
// no limit.
import { readContent } from './contactHandler.ts';

/** Two ids, a number and the name of an action take less than half of this. */
const MAX_REQUEST_BYTES = 1_000;
/** The same number as in the browser (src/lib/clapMemory.ts) and the database (FR1.2). */
const MAX_CLAPS = 50;
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** Four numbers from 0 to 255. */
const IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?!$)|$)){4}$/;

export interface ClapsRepository {
  get(article: string): Promise<{ outcome: 'open'; total: number } | { outcome: 'closed' }>;
  /** `claps` is how many the reader has given in all, so a repeated call changes nothing (FR3.2). */
  save(
    article: string,
    code: string,
    claps: number,
    addressHash: string,
  ): Promise<{ outcome: 'saved'; claps: number; total: number } | { outcome: 'closed' | 'limit' }>;
  /** The total is null when readers cannot clap for the article. */
  takeBack(article: string, code: string): Promise<{ outcome: 'taken_back'; total: number | null }>;
}

export interface ClapsSurroundings {
  repository: ClapsRepository;
  /** The secret that addresses are hashed with. */
  key: () => string | undefined;
  /** Never given an address, a hash, a code or the database's own message (FR5.3). */
  log: { error(message: string): void };
}

const answer = (status: number, body: Record<string, unknown>) => Response.json(body, { status });

const describe = (error: unknown) => (error instanceof Error ? error.message : 'unknown error');

const isId = (value: unknown): value is string => typeof value === 'string' && UUID.test(value);

/**
 * The address that claps are counted for, always written in the same way, or null when there is none.
 * For IPv6 it is the first 64 bits: one household has all addresses that begin with them, and could
 * otherwise use a new one for every clap.
 */
export function countedAddress(header: string | null): string | null {
  const address = header?.trim() ?? '';
  if (IPV4.test(address)) return address;
  if (!/^[0-9a-f:.]+$/i.test(address) || !address.includes(':')) return null;
  let written: string;
  try {
    // A web address has only one way to write an IPv6 address: short, and in hexadecimal.
    written = new URL(`http://[${address}]/`).hostname.slice(1, -1);
  } catch {
    return null;
  }
  const [before = '', after] = written.split('::');
  const first = before ? before.split(':') : [];
  const last = after ? after.split(':') : [];
  const groups = [...first, ...Array<string>(8 - first.length - last.length).fill('0'), ...last];
  // ::ffff:1.2.3.4 is the IPv4 address 1.2.3.4.
  if (groups.slice(0, 6).join(':') === '0:0:0:0:0:ffff') {
    return groups
      .slice(6)
      .map((group) => parseInt(group, 16))
      .flatMap((number) => [number >> 8, number & 255])
      .join('.');
  }
  return `${groups.slice(0, 4).join(':')}::/64`;
}

/** The key and the address, or what is missing. */
function findAddress(request: Request, key: ClapsSurroundings['key']) {
  // Cloudflare, in front of Supabase, sets this header itself. Nothing else is read: a caller can write
  // X-Forwarded-For, and would get a new limit with every made-up address.
  const address = countedAddress(request.headers.get('CF-Connecting-IP'));
  const secret = key()?.trim();
  if (!secret) return { missing: 'CLAP_ADDRESS_KEY is not set' };
  if (!address) return { missing: 'there is no address in CF-Connecting-IP' };
  return { address, secret };
}

async function hash(address: string, secret: string): Promise<string> {
  const bytes = (text: string) => new TextEncoder().encode(text);
  const algorithm = { name: 'HMAC', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('raw', bytes(secret), algorithm, false, ['sign']);
  const mark = new Uint8Array(await crypto.subtle.sign('HMAC', key, bytes(address)));
  return Array.from(mark, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function ask(request: Request, around: ClapsSurroundings): Promise<Response> {
  if (request.method !== 'POST') return answer(405, { error: 'method' });
  const { repository, key, log } = around;
  const { action, article, code, claps } = await readContent(request, MAX_REQUEST_BYTES);

  // For the release and the monitor: whether claps would be accepted. Saves nothing (A1).
  if (action === 'status') return answer(200, { ready: !('missing' in findAddress(request, key)) });
  if (!isId(article)) return answer(400, { error: 'invalid' });
  if (action === 'get') return answer(200, await repository.get(article));
  if (!isId(code)) return answer(400, { error: 'invalid' });
  if (action === 'take_back') return answer(200, await repository.takeBack(article, code));
  if (action !== 'save' || !Number.isInteger(claps)) return answer(400, { error: 'invalid' });
  const given = claps as number;
  if (given < 1 || given > MAX_CLAPS) return answer(400, { error: 'invalid' });

  const found = findAddress(request, key);
  if (found.missing !== undefined) {
    log.error(`no claps are accepted: ${found.missing}`);
    return answer(500, { error: 'internal' });
  }
  const saved = await repository.save(
    article,
    code,
    given,
    await hash(found.address, found.secret),
  );
  if (saved.outcome === 'limit') log.error('refused: the limit for an address is reached');
  return answer(200, saved);
}

/** Answers one request. */
export async function handleClapsRequest(
  request: Request,
  around: ClapsSurroundings,
): Promise<Response> {
  try {
    return await ask(request, around);
  } catch (error) {
    around.log.error(`request failed: ${describe(error)}`);
    return answer(500, { error: 'internal' });
  }
}
