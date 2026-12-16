import { describe, expect, it } from 'vitest';
import { TEST_LINE } from './draftTestData';
import { EDITORIAL_LINE, editorialLineText } from './editorialLine';

/** SHA-256 of both texts, for every version there has been. Add a line for a new version. */
const VERSIONS: Record<number, string> = {
  1: '31842dde456907f34dc5b9736eb162ad2f531ff4bf8abdf43f58c144f6d710d2',
};

async function fingerprint(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return [...hash].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

describe('the editorial line', () => {
  it('FR1.5: has a new version number when a word of it is changed', async () => {
    expect(await fingerprint(EDITORIAL_LINE.texts)).toBe(VERSIONS[EDITORIAL_LINE.version]);
  });

  it('FR1.1: is either not approved or approved on a day', () => {
    expect(EDITORIAL_LINE.approvedOn ?? '2026-12-16').toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('FR1.2: has the attitude to each of the eight parties, in both languages', () => {
    const attitudes = (language: 'sv' | 'en') =>
      EDITORIAL_LINE.texts[language].sections[1]?.points?.map((point) => point.split(': '));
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
    expect(attitudes('en')?.map(([, attitude]) => attitude)).toEqual([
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

  it('FR1.3: says what the attitudes may influence and what they never change', () => {
    const headings = EDITORIAL_LINE.texts.sv.sections.map((section) => section.heading);
    expect(headings).toContain('Vad hållningen får påverka');
    expect(headings).toContain('Vad hållningen aldrig ändrar');
  });

  it('is given as one text, with every part of it', () => {
    expect(editorialLineText(TEST_LINE, 'sv')).toBe(
      '# Testlinje\n\nVi provar.\n\n## Partier\n\nSå här.\n\n- Provpartiet: neutral',
    );
  });
});
