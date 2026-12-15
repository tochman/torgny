import { describe, expect, it } from 'vitest';
import { proposeSlug, toSlug } from './slug';

describe('the address from a headline (FR3.4)', () => {
  it.each([
    ['Är EU på väg åt höger?', 'ar-eu-pa-vag-at-hoger'],
    ['Riksdagen säger ja – igen', 'riksdagen-sager-ja-igen'],
    ['Élysée, Søren & Łódź', 'elysee-soren-lodz'],
    ['EU:s 27 länder', 'eu-s-27-lander'],
    ["Don't stop", 'dont-stop'],
    ['  --  ', ''],
  ])('"%s" becomes "%s"', (headline, slug) => expect(toSlug(headline)).toBe(slug));

  it('cuts a long one between words', () => {
    const slug = toSlug('Europa '.repeat(30));
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith('europa')).toBe(true);
    expect(toSlug('a'.repeat(200))).toHaveLength(80);
  });

  it('is never empty when it is proposed', () => {
    expect(proposeSlug('Привет', 'artikel')).toBe('artikel');
  });
});
