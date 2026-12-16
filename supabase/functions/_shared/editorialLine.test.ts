import { describe, expect, it } from 'vitest';
import { TEST_LINE } from './draftTestData';
import { EDITORIAL_LINE, editorialLineText } from './editorialLine';
import { PARTY_ATTITUDES } from './partyAttitudes';

/**
 * SHA-256 of everything the writer gets from them, in both languages, for every version there has
 * been. Add a line for a new version. Version 1 had the attitudes in the text itself.
 */
const VERSIONS: Record<number, string> = {
  1: '31842dde456907f34dc5b9736eb162ad2f531ff4bf8abdf43f58c144f6d710d2',
  2: 'a9feb2aee315984fbfddb94ffe8b0a7206fee496bbfd442ba8dca403d6b9a8c7',
};

async function fingerprint(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return [...hash].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

describe('the editorial line', () => {
  it('FR1.5: has a new version number when a word of it is changed', async () => {
    expect(await fingerprint([EDITORIAL_LINE.texts, PARTY_ATTITUDES])).toBe(
      VERSIONS[EDITORIAL_LINE.version],
    );
  });

  it('FR1.1: is either not approved or approved on a day', () => {
    expect(EDITORIAL_LINE.approvedOn ?? '2026-12-16').toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('FR1.2: has the attitude to each of the eight parties, in both languages', () => {
    const attitudes = (language: 'sv' | 'en') =>
      PARTY_ATTITUDES[language].map((attitude) => attitude.split(': '));
    expect(attitudes('sv')).toEqual([
      ['Sverigedemokraterna', 'mycket negativ'],
      ['Centerpartiet', 'negativ'],
      ['Liberalerna', 'negativ'],
      ['Socialdemokraterna', 'neutral med dragning åt det negativa'],
      ['Moderaterna', 'neutral med dragning åt det negativa'],
      ['Kristdemokraterna', 'neutral med dragning åt det negativa'],
      ['Vänsterpartiet', 'neutral'],
      ['Miljöpartiet', 'neutral'],
    ]);
    expect(attitudes('en').map(([, attitude]) => attitude)).toEqual([
      'very negative',
      'negative',
      'negative',
      'neutral, leaning negative',
      'neutral, leaning negative',
      'neutral, leaning negative',
      'neutral',
      'neutral',
    ]);
  });

  it('FR1.2: names no party where readers can see it', () => {
    const shown = JSON.stringify(EDITORIAL_LINE);
    for (const attitude of [...PARTY_ATTITUDES.sv, ...PARTY_ATTITUDES.en]) {
      const [party = ''] = attitude.split(/ \(|: /);
      expect(shown).not.toContain(party);
    }
  });

  it('FR1.3: says what the attitudes may influence and what they never change', () => {
    const headings = EDITORIAL_LINE.texts.sv.sections.map((section) => section.heading);
    expect(headings).toContain('Vad vår hållning får påverka');
    expect(headings).toContain('Vad vår hållning aldrig ändrar');
  });

  it('is given as one text, with every part of it', () => {
    expect(editorialLineText(TEST_LINE, 'sv')).toBe(
      '# Testlinje\n\nVi provar.\n\n## Partier\n\nSå här.\n\n- Provpartiet: neutral',
    );
  });
});
