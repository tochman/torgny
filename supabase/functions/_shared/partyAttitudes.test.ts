// The attitudes in this test are INVENTED, see TEST_ATTITUDES.
import { describe, expect, it } from 'vitest';
import { TEST_ATTITUDES } from './draftTestData';
import {
  ATTITUDE_STEPS,
  PARTIES,
  PARTY_NAMES,
  STEP_WORDS,
  type AttitudeStep,
  attitudeLines,
} from './partyAttitudes';

describe('the attitudes to the parties', () => {
  it('FR2.5: are about the eight parties in the Riksdag, by name in both languages', () => {
    expect(PARTIES).toEqual(['S', 'SD', 'M', 'C', 'V', 'KD', 'MP', 'L']);
    for (const names of [PARTY_NAMES.sv, PARTY_NAMES.en]) {
      expect(Object.keys(names)).toEqual([...PARTIES]);
      expect(new Set(Object.values(names)).size).toBe(8);
    }
    for (const party of PARTIES)
      expect(PARTY_NAMES.en[party]).toContain(`(${PARTY_NAMES.sv[party]})`);
  });

  it('FR2.3: are chosen from seven steps, each with words of its own in both languages', () => {
    expect(ATTITUDE_STEPS).toEqual([
      'very_negative',
      'negative',
      'leaning_negative',
      'neutral',
      'leaning_positive',
      'positive',
      'very_positive',
    ]);
    const words = (language: 'sv' | 'en') =>
      ATTITUDE_STEPS.map((step) => STEP_WORDS[language][step]);
    expect(words('sv')).toEqual([
      'mycket negativ',
      'negativ',
      'neutral med dragning åt det negativa',
      'neutral',
      'neutral med dragning åt det positiva',
      'positiv',
      'mycket positiv',
    ]);
    expect(words('en')).toEqual([
      'very negative',
      'negative',
      'neutral, leaning negative',
      'neutral',
      'neutral, leaning positive',
      'positive',
      'very positive',
    ]);
  });

  it('FR3.4: are given to the writer as one line for each party, in the language of the draft', () => {
    expect(attitudeLines(TEST_ATTITUDES, 'sv')).toEqual([
      'Socialdemokraterna: mycket positiv',
      'Sverigedemokraterna: positiv',
      'Moderaterna: neutral med dragning åt det positiva',
      'Centerpartiet: neutral',
      'Vänsterpartiet: neutral med dragning åt det negativa',
      'Kristdemokraterna: negativ',
      'Miljöpartiet: mycket negativ',
      'Liberalerna: mycket positiv',
    ]);
    expect(attitudeLines(TEST_ATTITUDES, 'en').slice(0, 3)).toEqual([
      'Social Democrats (Socialdemokraterna): very positive',
      'Sweden Democrats (Sverigedemokraterna): positive',
      'Moderates (Moderaterna): neutral, leaning positive',
    ]);
  });

  it('FR3.4: are in the order of the page, whatever order they are stored in', () => {
    const reversed = Object.fromEntries(
      Object.entries(TEST_ATTITUDES).reverse(),
    ) as typeof TEST_ATTITUDES;
    expect(attitudeLines(reversed, 'sv')).toEqual(attitudeLines(TEST_ATTITUDES, 'sv'));
    const changed: AttitudeStep = 'neutral';
    expect(attitudeLines({ ...TEST_ATTITUDES, L: changed }, 'sv').at(-1)).toBe(
      'Liberalerna: neutral',
    );
  });
});
