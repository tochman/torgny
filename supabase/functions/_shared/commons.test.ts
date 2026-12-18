// Commons with a network of our own. Nothing here calls Wikimedia.
import { describe, expect, it, vi } from 'vitest';
import {
  CommonsError,
  MAX_FILE_BYTES,
  USER_AGENT,
  allowedFileUrl,
  askCommons,
  creditOf,
  fetchFile,
  freeLicence,
  pageUrlOf,
  plainText,
  readFile,
  readResults,
  searchUrl,
} from './commons';

const UPLOAD =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/Riksdagshuset.jpg/330px-Riksdagshuset.jpg';

function page(
  index: number,
  title: string,
  licence: string,
  artist: string,
  more: Record<string, unknown> = {},
) {
  return {
    ns: 6,
    title: `File:${title}`,
    index,
    imageinfo: [
      {
        mime: 'image/jpeg',
        thumburl: `${UPLOAD}?utm_source=commons.wikimedia.org`,
        url: UPLOAD,
        extmetadata: {
          Artist: { value: artist },
          LicenseShortName: { value: licence },
          ImageDescription: { value: '<b>Riksdagshuset</b> i Stockholm' },
        },
        ...more,
      },
    ],
  };
}

const search = (pages: unknown[], next?: number) => ({
  ...(next !== undefined && { continue: { gsroffset: next } }),
  query: { pages },
});

const failure = (work: Promise<unknown>) =>
  work.then(
    () => 'no failure',
    (error: unknown) => (error instanceof CommonsError ? error.failure : 'another error'),
  );

describe('the search (FR1.2, FR1.3, FR1.5)', () => {
  it('asks Commons only, for files, 12 at a time, from where the last ones ended', () => {
    const url = new URL(searchUrl('riksdagen', 24));
    expect(url.origin).toBe('https://commons.wikimedia.org');
    expect(url.searchParams.get('gsrnamespace')).toBe('6');
    expect(url.searchParams.get('gsrlimit')).toBe('12');
    expect(url.searchParams.get('gsroffset')).toBe('24');
    expect(url.searchParams.get('gsrsearch')).toContain('riksdagen');
    expect(url.searchParams.get('iiprop')).toBe('url|size|mime|extmetadata');
  });

  it('gives each result its title, thumbnail, author and licence, in Commons order, and where more start', () => {
    const { results, next } = readResults(
      search(
        [
          page(2, 'B.jpg', 'CC BY 2.0', 'Bertil'),
          page(
            1,
            'Riksdagshuset (2020).jpg',
            'CC BY-SA 4.0',
            '<a href="//commons.wikimedia.org/wiki/User:Anna">Anna &amp; Ek</a>',
          ),
        ],
        12,
      ),
    );
    expect(results[0]).toEqual({
      title: 'Riksdagshuset (2020).jpg',
      thumbUrl: UPLOAD,
      pageUrl: 'https://commons.wikimedia.org/wiki/File:Riksdagshuset_%282020%29.jpg',
      author: 'Anna & Ek',
      licence: 'CC BY-SA 4.0',
      available: true,
    });
    expect(results[1]?.title).toBe('B.jpg');
    expect(next).toBe(12);
  });

  it('shows a result that is not free, or has no author, as unavailable (FR1.4)', () => {
    const { results, next } = readResults(
      search([page(1, 'A.jpg', 'CC BY-NC 4.0', 'Anna'), page(2, 'B.jpg', 'CC0', '')]),
    );
    expect(results.map((result) => result.available)).toEqual([false, false]);
    expect(results[1]?.licence).toBe('CC0');
    expect(next).toBeNull();
  });

  it('leaves out files that are not JPEG, PNG or WebP, and thumbnails elsewhere than Wikimedia', () => {
    const { results } = readResults(
      search([
        page(1, 'A.gif', 'CC0', 'Anna', { mime: 'image/gif' }),
        page(2, 'B.jpg', 'CC0', 'Anna', { thumburl: 'https://example.org/b.jpg' }),
      ]),
    );
    expect(results).toEqual([]);
  });
});

describe('licences and credits (FR1.4, FR3.1)', () => {
  it.each([
    ['Public domain', 'Public domain'],
    ['PD-old', 'Public domain'],
    ['CC0', 'CC0'],
    ['cc by-sa 3.0 de', 'CC BY-SA 3.0 de'],
    ['CC BY 2.0', 'CC BY 2.0'],
    ['CC BY-NC-SA 4.0', null],
    ['CC BY-ND 4.0', null],
    ['GFDL', null],
    ['', null],
  ])('%s is %s', (name, expected) => {
    expect(freeLicence(name)).toBe(expected);
  });

  it('writes the credit from the author as plain text', () => {
    const author = plainText('<span>Anna&#160;Ek</span>\n');
    expect(creditOf(author, 'CC BY 4.0')).toBe('Foto: Anna Ek, CC BY 4.0, via Wikimedia Commons');
  });

  it('keeps a very long author within the credit field', () => {
    expect(creditOf('A'.repeat(400), 'CC0').length).toBeLessThanOrEqual(300);
  });

  it('writes the page address without parentheses that could end a link early', () => {
    expect(pageUrlOf('File:A (b).jpg')).toBe(
      'https://commons.wikimedia.org/wiki/File:A_%28b%29.jpg',
    );
  });
});

describe('a picked file (FR2.1, NFR3)', () => {
  it('is checked again: its licence, author and address', () => {
    expect(readFile(search([page(1, 'A.jpg', 'CC BY 4.0', 'Anna')]))).toEqual({
      title: 'A.jpg',
      fileUrl: UPLOAD,
      pageUrl: 'https://commons.wikimedia.org/wiki/File:A.jpg',
      description: 'Riksdagshuset i Stockholm',
      credit: 'Foto: Anna, CC BY 4.0, via Wikimedia Commons',
    });
    expect(() => readFile(search([page(1, 'A.jpg', 'CC BY-NC 4.0', 'Anna')]))).toThrow(
      CommonsError,
    );
    expect(() => readFile(search([]))).toThrow('not_found');
  });

  it.each([
    ['https://upload.wikimedia.org/a/b.jpg?x=1', 'https://upload.wikimedia.org/a/b.jpg'],
    ['https://thumb.wikimedia.org/a/b.jpg', 'https://upload.wikimedia.org/a/b.jpg'],
    ['http://upload.wikimedia.org/a/b.jpg', null],
    ['https://upload.wikimedia.org.example.org/a.jpg', null],
    ['https://user@upload.wikimedia.org/a.jpg', null],
    ['not an address', null],
  ])('%s is fetched from %s', (address, expected) => {
    expect(allowedFileUrl(address)).toBe(expected);
  });

  it('is fetched with Torgny’s name and no redirects to follow', async () => {
    const send = vi.fn(() =>
      Promise.resolve(
        new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/jpeg' } }),
      ),
    );
    const file = await fetchFile(UPLOAD, send);
    expect(file).toEqual({ bytes: new Uint8Array([1, 2, 3]), type: 'image/jpeg' });
    expect(send).toHaveBeenCalledWith(
      UPLOAD,
      expect.objectContaining({
        headers: { 'User-Agent': USER_AGENT },
        redirect: 'manual',
      }),
    );
  });

  it('is never fetched from another host', async () => {
    const send = vi.fn();
    expect(await failure(fetchFile('https://example.org/a.jpg', send))).toBe('not_allowed');
    expect(send).not.toHaveBeenCalled();
  });

  it('is refused when it is a redirect, another type, or larger than 15 MB', async () => {
    const answer = (response: Response) => () => Promise.resolve(response);
    expect(await failure(fetchFile(UPLOAD, answer(new Response(null, { status: 302 }))))).toBe(
      'not_allowed',
    );
    expect(
      await failure(
        fetchFile(
          UPLOAD,
          answer(new Response('<svg/>', { headers: { 'content-type': 'image/svg+xml' } })),
        ),
      ),
    ).toBe('not_allowed');
    const large = new Response('x', {
      headers: { 'content-type': 'image/png', 'content-length': String(MAX_FILE_BYTES + 1) },
    });
    expect(await failure(fetchFile(UPLOAD, answer(large)))).toBe('too_large');
  });
});

describe('when Commons is busy (FR5.1, NFR2)', () => {
  const busy = () =>
    Promise.resolve(Response.json({ error: { code: 'cirrussearch-too-busy-error' } }));
  const found = () => Promise.resolve(Response.json(search([])));

  it('asks once more, with Torgny’s name, and gives the answer', async () => {
    const send = vi.fn().mockImplementationOnce(busy).mockImplementationOnce(found);
    expect(await askCommons(searchUrl('a', 0), send)).toEqual(search([]));
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0]?.[1]).toMatchObject({ headers: { 'User-Agent': USER_AGENT } });
  });

  it('gives up after the second try', async () => {
    const send = vi.fn(() => Promise.resolve(new Response('fault', { status: 503 })));
    expect(await failure(askCommons(searchUrl('a', 0), send))).toBe('busy');
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('counts no connection as busy, and does not try again when Commons says no', async () => {
    expect(
      await failure(askCommons(searchUrl('a', 0), () => Promise.reject(new Error('offline')))),
    ).toBe('busy');
    const refusing = vi.fn(() => Promise.resolve(new Response('no', { status: 403 })));
    expect(await failure(askCommons(searchUrl('a', 0), refusing))).toBe('busy');
    expect(refusing).toHaveBeenCalledTimes(1);
  });

  it('tries a file once more when Wikimedia has a fault', async () => {
    const send = vi
      .fn()
      .mockImplementationOnce(() => Promise.resolve(new Response('fault', { status: 502 })))
      .mockImplementationOnce(() =>
        Promise.resolve(new Response('x', { headers: { 'content-type': 'image/webp' } })),
      );
    expect((await fetchFile(UPLOAD, send)).type).toBe('image/webp');
  });
});
