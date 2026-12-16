import { describe, expect, it } from 'vitest';
import { TEST_LINE } from './draftTestData';
import { EDITORIAL_LINE, editorialLineText } from './editorialLine';
import { PARTY_NAMES } from './partyAttitudes';

/**
 * SHA-256 of the text that readers see, in both languages, for every version there has been. Add a
 * line for a new version.
 *
 * Until US-0713, Torgny's attitude to each party was counted in. They are now in the database, with
 * versions of their own, so the line for version 2 was replaced once, without a word of its text being
 * changed. The line for version 1 is as it was made then, with the attitudes in the text itself.
 */
const VERSIONS: Record<number, string> = {
  1: '31842dde456907f34dc5b9736eb162ad2f531ff4bf8abdf43f58c144f6d710d2',
  2: '217132f13d0243db484e108c719291b4dcbcd3a236ce6807d85c4f7a6c5dec79',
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

  it('FR1.2: names no party where readers can see it', () => {
    const shown = JSON.stringify(EDITORIAL_LINE);
    const names = [...Object.values(PARTY_NAMES.sv), ...Object.values(PARTY_NAMES.en)];
    expect(names).toHaveLength(16);
    for (const name of names) expect(shown).not.toContain(name.split(' (')[0]);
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
