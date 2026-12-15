import { describe, expect, it, vi } from 'vitest';
import {
  type DecodedImage,
  MAX_FILE_BYTES,
  prepareImage,
  prepareImageWith,
  scaledSize,
} from './imageFile';

const file = (type: string, size = 10) => {
  const blob = new Blob(['x'], { type });
  Object.defineProperty(blob, 'size', { value: size });
  return blob;
};

/** A browser that can make the given types. */
function tools(canMake: string[], image: DecodedImage = { width: 4000, height: 3000 }) {
  return {
    decode: vi.fn(async () => image),
    encode: vi.fn(
      async (_image: DecodedImage, _size: DecodedImage, type: string): Promise<Blob | null> =>
        new Blob(['y'], { type: canMake.includes(type) ? type : 'image/png' }),
    ),
  };
}

describe('preparing an image (FR5.1, FR5.2)', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp'])(
    'draws a %s again as WebP, scaled down',
    async (type) => {
      const browser = tools(['image/webp', 'image/jpeg']);
      const result = await prepareImageWith(file(type), browser);
      expect(result).toMatchObject({ ok: true, data: { type: 'image/webp' } });
      expect(browser.encode.mock.calls[0]?.[1]).toEqual({ width: 1600, height: 1200 });
    },
  );

  it('makes a JPEG in a browser that cannot make WebP', async () => {
    expect(await prepareImageWith(file('image/jpeg'), tools(['image/jpeg']))).toMatchObject({
      ok: true,
      data: { type: 'image/jpeg' },
    });
  });

  it.each(['image/gif', 'image/svg+xml', 'application/pdf', ''])('refuses "%s"', async (type) => {
    expect(await prepareImage(file(type))).toEqual({ ok: false, error: 'type' });
  });

  it('refuses more than 10 MB, but not exactly 10', async () => {
    const browser = tools(['image/webp']);
    expect(await prepareImageWith(file('image/png', MAX_FILE_BYTES + 1), browser)).toEqual({
      ok: false,
      error: 'size',
    });
    expect((await prepareImageWith(file('image/png', MAX_FILE_BYTES), browser)).ok).toBe(true);
  });

  it('says when the file cannot be read or drawn', async () => {
    const broken = { ...tools([]), decode: vi.fn(() => Promise.reject(new Error('broken'))) };
    expect(await prepareImageWith(file('image/jpeg'), broken)).toEqual({
      ok: false,
      error: 'unreadable',
    });
    expect(await prepareImageWith(file('image/jpeg'), tools([]))).toEqual({
      ok: false,
      error: 'unreadable',
    });
  });

  it('scales the longest side to 1,600 px and never makes an image larger', () => {
    expect(scaledSize({ width: 1000, height: 3200 })).toEqual({ width: 500, height: 1600 });
    expect(scaledSize({ width: 800, height: 600 })).toEqual({ width: 800, height: 600 });
    expect(scaledSize({ width: 9000, height: 2 })).toEqual({ width: 1600, height: 1 });
  });
});
