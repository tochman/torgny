// The parties in the Riksdag and the scale that Torgny's attitude to each of them is chosen from
// (US-0713). The editor tool and the writer of drafts read the same words here.
//
// What the attitudes are does NOT stand here. The project's source code is public, and the attitudes
// are internal: they are chosen in the editor tool and stored in the database, version by version.
// Never write them in a file. src/architecture.test.ts checks that no source gives a party a step, and
// that no page for readers uses this file.
//
// The codes are also in supabase/migrations/20261222090000_party_attitudes.sql. Keep them in step.
import type { LineLanguage } from './editorialLine.ts';

/** In the order of the page in the tool, which is also the order the writer gets. */
export const PARTIES = ['S', 'SD', 'M', 'C', 'V', 'KD', 'MP', 'L'] as const;
export type Party = (typeof PARTIES)[number];

/** The scale, from one end to the other. */
export const ATTITUDE_STEPS = [
  'very_negative',
  'negative',
  'leaning_negative',
  'neutral',
  'leaning_positive',
  'positive',
  'very_positive',
] as const;
export type AttitudeStep = (typeof ATTITUDE_STEPS)[number];

/** A step for every party. */
export type Attitudes = Record<Party, AttitudeStep>;

export const PARTY_NAMES: Record<LineLanguage, Record<Party, string>> = {
  sv: {
    S: 'Socialdemokraterna',
    SD: 'Sverigedemokraterna',
    M: 'Moderaterna',
    C: 'Centerpartiet',
    V: 'Vänsterpartiet',
    KD: 'Kristdemokraterna',
    MP: 'Miljöpartiet',
    L: 'Liberalerna',
  },
  en: {
    S: 'Social Democrats (Socialdemokraterna)',
    SD: 'Sweden Democrats (Sverigedemokraterna)',
    M: 'Moderates (Moderaterna)',
    C: 'Centre Party (Centerpartiet)',
    V: 'Left Party (Vänsterpartiet)',
    KD: 'Christian Democrats (Kristdemokraterna)',
    MP: 'Green Party (Miljöpartiet)',
    L: 'Liberals (Liberalerna)',
  },
};

export const STEP_WORDS: Record<LineLanguage, Record<AttitudeStep, string>> = {
  sv: {
    very_negative: 'mycket negativ',
    negative: 'negativ',
    leaning_negative: 'neutral med dragning åt det negativa',
    neutral: 'neutral',
    leaning_positive: 'neutral med dragning åt det positiva',
    positive: 'positiv',
    very_positive: 'mycket positiv',
  },
  en: {
    very_negative: 'very negative',
    negative: 'negative',
    leaning_negative: 'neutral, leaning negative',
    neutral: 'neutral',
    leaning_positive: 'neutral, leaning positive',
    positive: 'positive',
    very_positive: 'very positive',
  },
};

/** One line for each party, as the writer gets them (FR3.4). */
export function attitudeLines(attitudes: Attitudes, language: LineLanguage): string[] {
  return PARTIES.map(
    (party) => `${PARTY_NAMES[language][party]}: ${STEP_WORDS[language][attitudes[party]]}`,
  );
}
