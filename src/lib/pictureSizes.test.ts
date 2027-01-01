import { afterEach, describe, expect, it, vi } from 'vitest';
import { pictureSrcSet } from './pictureSizes';

describe('pictureSrcSet (NFR3)', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('offers smaller copies, cut to the shape they are shown in', () => {
    const offered = pictureSrcSet('/images/sample/riksdag.webp', '16 / 10')!.split(', ');
    expect(offered).toHaveLength(5);
    expect(offered[2]).toBe(
      '/.netlify/images?url=%2Fimages%2Fsample%2Friksdag.webp&w=750&h=469&fit=cover&q=60 750w',
    );
    expect(pictureSrcSet('/images/a.webp')).not.toContain('fit=');
  });

  it("takes pictures in Torgny's storage", () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://torgny.example.org/');
    const stored = 'https://torgny.example.org/storage/v1/object/public/images/a.webp';
    expect(pictureSrcSet(stored)).toContain(encodeURIComponent(stored));
  });

  it("never sends contributors' pictures or other sites' through the service (US-0201 NFR2.9)", () => {
    expect(pictureSrcSet('/bilder/text/picture.webp', '4 / 3')).toBeUndefined();
    expect(pictureSrcSet('https://upload.wikimedia.org/a.jpg')).toBeUndefined();
    vi.stubEnv('VITE_SUPABASE_URL', '');
    expect(pictureSrcSet('https://x.org/storage/v1/object/public/images/a.webp')).toBeUndefined();
  });
});
