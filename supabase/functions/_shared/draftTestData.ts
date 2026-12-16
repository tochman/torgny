// Invented data for the tests of the function `write-draft`. Not used by any function.
import type { EditorialLine } from './editorialLine.ts';
import type { FeedAnalysis } from './feedFormat.ts';
import type { Attitudes } from './partyAttitudes.ts';

/**
 * INVENTED. The scale from its top to its bottom, over the parties in their order. It says nothing
 * about Torgny's own attitudes, which must never be written in this public repository.
 */
export const TEST_ATTITUDES: Attitudes = {
  S: 'very_positive',
  SD: 'positive',
  M: 'leaning_positive',
  C: 'neutral',
  V: 'leaning_negative',
  KD: 'negative',
  MP: 'very_negative',
  L: 'very_positive',
};

export const TEST_LINE: EditorialLine = {
  version: 7,
  approvedOn: '2026-12-16',
  texts: {
    sv: {
      title: 'Testlinje',
      introduction: 'Vi provar.',
      sections: [{ heading: 'Partier', text: 'Så här.', points: ['Provpartiet: neutral'] }],
    },
    en: {
      title: 'Test line',
      introduction: 'We try.',
      sections: [{ heading: 'Parties', text: 'Like this.', points: ['Test Party: neutral'] }],
    },
  },
};

export function testAnalysis(changes: Partial<FeedAnalysis> = {}): FeedAnalysis {
  return {
    id: '2026-12-15-testanalys',
    version: 'a'.repeat(16),
    status: 'published',
    type: 'interpellations',
    publishedOn: '2026-12-15',
    changedOn: '2026-12-15',
    covers: null,
    languages: {
      sv: {
        title: 'Frågor om värmen',
        summary: 'KÄLLANS SAMMANFATTNING',
        pageUrl: 'https://monitor.example.org/sv',
        body: 'KÄLLANS EGEN TEXT',
      },
      en: null,
    },
    documents: [
      { id: 'HD10458', title: 'Interpellation', url: 'https://example.org/1' },
      { id: '', title: 'Kan inte pekas ut', url: null },
      { id: 'HD3', title: null, url: null },
    ],
    evidence: {
      status: 'available',
      specialists: [
        {
          role: 'energy',
          summary: 'SPECIALISTENS SAMMANFATTNING',
          confidence: 'high',
          findings: [
            {
              statement: 'Värmen blev dyrare.',
              confidence: 'low',
              evidence: [
                { source: 'SCB', excerpt: 'Priset steg.', url: 'https://example.org/scb' },
              ],
            },
          ],
          openQuestions: ['Vad händer i vår?'],
        },
        {
          role: 'budget',
          summary: null,
          confidence: 'medium',
          findings: [{ statement: 'Stödet är kvar.', confidence: 'high', evidence: [] }],
          openQuestions: [],
        },
      ],
    },
    changes: [],
    ...changes,
  };
}

/** An answer as the writer gives it when everything is right. */
export function testAnswer(changes: Record<string, unknown> = {}): Record<string, unknown> {
  const paragraph = 'Torgny tycker att värmen ska vara billig för alla som bor här. '.repeat(15);
  return {
    headline: 'Värmen är för dyr',
    standfirst: 'Priset steg. Det borde oroa fler.',
    body: `${paragraph}\n\n## Det starkaste motargumentet\n\n${paragraph}\n\n- En **sak**\n- En *annan*`,
    claims: [{ claim: 'Värmen blev dyrare.', labels: ['F1', 'D1'] }],
    ...changes,
  };
}
