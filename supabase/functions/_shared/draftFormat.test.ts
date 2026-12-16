import { describe, expect, it } from 'vitest';
import { toSlug } from '../../../src/editorial/slug';
import { DraftFormatError, draftSlug, readDraft } from './draftFormat';
import { referencesOf } from './draftPrompt';
import { testAnalysis, testAnswer } from './draftTestData';

const references = referencesOf(testAnalysis());
const read = (changes: Record<string, unknown> = {}) => readDraft(testAnswer(changes), references);
const claim = (labels: unknown) =>
  read({ claims: [{ claim: 'Ett påstående.', labels }] }).claims[0];
const longText = 'ord '.repeat(400);

describe('readDraft', () => {
  it('FR4.1: reads a whole answer, with an address from the headline', () => {
    const draft = read();
    expect(draft).toMatchObject({
      slug: 'varmen-ar-for-dyr',
      headline: 'Värmen är för dyr',
      standfirst: 'Priset steg. Det borde oroa fler.',
    });
    expect(draft.body).toContain('\n\n## Det starkaste motargumentet\n\n');
    expect(draft.claims).toEqual([
      {
        claim: 'Värmen blev dyrare.',
        supported: true,
        pointers: [references.get('F1'), references.get('D1')],
      },
    ]);
  });

  it('FR3.4: marks a claim without a label, or with one that the analysis does not have', () => {
    expect(claim([])).toMatchObject({ supported: false, pointers: [] });
    expect(claim(['D9'])).toMatchObject({ supported: false, pointers: [] });
    expect(claim(['D1', 'D9'])).toMatchObject({
      supported: false,
      pointers: [references.get('D1')],
    });
    expect(claim(['D1', 'D1'])).toMatchObject({
      supported: true,
      pointers: [references.get('D1')],
    });
  });

  it('FR3.8: adds the empty lines that an article needs, and takes away labels', () => {
    const { body } = read({
      body: `${longText}slut (D1, F2).\n## Rubrik\nText:\n* Ett\n* Två\r\n\r\n\r\nSlut [F1].`,
    });
    expect(body.slice(body.indexOf('slut'))).toBe(
      'slut.\n\n## Rubrik\n\nText:\n\n- Ett\n- Två\n\nSlut.',
    );
  });

  it.each([
    ['a link', '[text](https://example.org)'],
    ['an image', '![alt](/images/x.webp)'],
    ['a web address', 'Se https://example.org'],
    ['a table', '| a | b |'],
    ['HTML', '<b>fet</b>'],
    ['a deeper heading', '### Rubrik'],
    ['a quotation block', '> Citat'],
    ['code', '```js'],
    ['a rule', '---'],
  ])('FR3.8, NFR2: refuses %s in the text', (_name, part) => {
    expect(() => read({ body: `${longText}\n\n${part}` })).toThrow(/^body: /);
  });

  it.each([
    ['no object', null, 'answer'],
    ['no headline', testAnswer({ headline: ' ' }), 'headline'],
    ['a headline that is too long', testAnswer({ headline: 'x'.repeat(201) }), 'headline'],
    ['no summary', testAnswer({ standfirst: null }), 'standfirst'],
    ['half a character', testAnswer({ standfirst: 'a\ud800' }), 'standfirst'],
    ['a null character', testAnswer({ body: `${longText}\0` }), 'body'],
    ['too little text', testAnswer({ body: 'Kort.' }), 'body: 1 words'],
    ['too much text', testAnswer({ body: 'ord '.repeat(1801) }), 'body: 1801 words'],
    ['no claims', testAnswer({ claims: [] }), 'claims: 0'],
    ['claims of another kind', testAnswer({ claims: [{ claim: 'x', labels: 'D1' }] }), 'claims'],
  ])('NFR2: refuses an answer with %s', (_name, answer, fault) => {
    expect(() => readDraft(answer, references)).toThrow(new DraftFormatError(fault));
  });

  it('proposes the same address as the editor tool', () => {
    for (const headline of [
      'Är EU på väg åt höger?',
      "Torgny's ‘Łódź’ & Ærø",
      'Ett mycket långt ord och en rubrik som fortsätter långt förbi det som får plats i adressen',
    ])
      expect(draftSlug(headline)).toBe(toSlug(headline));
    expect(draftSlug('???')).toBe('analys');
  });
});
