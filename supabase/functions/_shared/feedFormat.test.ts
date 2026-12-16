import { describe, expect, it } from 'vitest';
import { FeedFormatError, hasText, readAnalysis, readIndex } from './feedFormat';

const ID = '2026-12-15-testanalys';
const VERSION = '0123456789abcdef';

function file(changes: Record<string, unknown> = {}) {
  return {
    schemaVersion: 1,
    id: ID,
    version: VERSION,
    status: 'published',
    type: 'interpellations',
    publishedOn: '2026-12-15',
    changedOn: '2026-12-16',
    covers: { start: '2026-12-14', end: '2026-12-15' },
    aiGenerated: true,
    languages: {
      sv: {
        title: 'Rubrik',
        summary: '',
        pageUrl: 'https://example.org/sv.html',
        body: '## Ingress',
      },
      en: null,
    },
    documents: [{ id: 'HD10445', title: null, url: 'https://data.riksdagen.se/dokument/HD10445' }],
    evidence: {
      status: 'available',
      specialists: [
        {
          role: 'Risk',
          summary: 'A risk.',
          confidence: 'high',
          findings: [
            {
              statement: 'It may fail.',
              confidence: 'low',
              evidence: [{ source: 'imf', excerpt: '' }],
            },
          ],
          openQuestions: ['When?'],
        },
      ],
    },
    changes: [{ on: '2026-12-16', kind: 'corrected', reason: 'Fel siffra' }],
    ...changes,
  };
}

const entry = (changes: Record<string, unknown> = {}) => ({
  id: ID,
  version: VERSION,
  status: 'published',
  hasBody: { sv: true, en: false },
  ...changes,
});
const index = (...articles: unknown[]) => ({ schemaVersion: 1, articles });

/** The field that is named when a file is refused. */
function faultOf(content: unknown): string {
  try {
    readAnalysis(content);
  } catch (error) {
    if (error instanceof FeedFormatError) return error.message;
    throw error;
  }
  return 'accepted';
}

describe("an analysis's file (FR2.4, FR3.2)", () => {
  it('keeps everything the source gave, and says what it did not give', () => {
    const given = file();
    expect({ schemaVersion: 1, aiGenerated: true, ...readAnalysis(given) }).toEqual({
      ...given,
      languages: { sv: { ...given.languages.sv, summary: null }, en: null },
      evidence: {
        status: 'available',
        specialists: [
          {
            ...given.evidence.specialists[0],
            findings: [
              {
                statement: 'It may fail.',
                confidence: 'low',
                evidence: [{ source: 'imf', excerpt: null, url: null }],
              },
            ],
          },
        ],
      },
    });
  });

  it('drops fields that Torgny does not know', () => {
    expect(readAnalysis(file({ feedUrl: 'https://example.net' }))).not.toHaveProperty('feedUrl');
  });

  it('reads a withdrawn analysis, which has no text', () => {
    const analysis = readAnalysis(
      file({
        status: 'withdrawn',
        languages: { sv: null, en: null },
        documents: [],
        evidence: { status: 'not-available' },
      }),
    );
    expect(analysis.evidence).toEqual({ status: 'not-available' });
    expect(hasText(analysis)).toBe(false);
    expect(hasText(readAnalysis(file()))).toBe(true);
  });

  it.each([
    ['schemaVersion', { schemaVersion: 2 }],
    ['id', { id: '../index' }],
    ['version', { version: 'ABC' }],
    ['status', { status: 'draft' }],
    ['aiGenerated', { aiGenerated: false }],
    ['publishedOn', { publishedOn: '2026-02-30' }],
    ['covers.end', { covers: { start: '2026-12-14' } }],
    ['languages.sv.title', { languages: { sv: { title: ' ', pageUrl: 'https://x.se' } } }],
    [
      'languages.en.pageUrl',
      { languages: { sv: null, en: { title: 'T', pageUrl: 'javascript:alert(1)' } } },
    ],
    [
      'languages.sv.body',
      { languages: { sv: { title: 'T', pageUrl: 'https://x.se', body: 'a\0b' } } },
    ],
    ['documents', { documents: {} }],
    ['evidence.specialists', { evidence: { status: 'available' } }],
    ['changes[0].kind', { changes: [{ on: '2026-12-16', kind: 'other', reason: 'R' }] }],
  ])('refuses a file with a wrong %s, and names only the field', (field, changes) => {
    expect(faultOf(file(changes))).toBe(field);
  });

  it('keeps a malformed document as it was supplied, and fills in nothing (review FR3.1, FR3.5)', () => {
    const documents = [
      { id: 'HD10445', title: null, url: 'javascript:alert(1)' },
      { id: 42, title: ['a'], url: { href: 'https://example.org' } },
      {},
      { id: ' ', title: 'a\0b', url: ' www.riksdagen.se' },
      'HD10446',
      ['HD10447'],
      null,
    ];
    expect(readAnalysis(file({ documents })).documents).toEqual([
      { id: 'HD10445', title: null, url: 'javascript:alert(1)' },
      { id: '42', title: '["a"]', url: '{"href":"https://example.org"}' },
      { id: '', title: null, url: null },
      { id: '', title: 'a\uFFFDb', url: ' www.riksdagen.se' },
      { id: '', title: null, url: 'HD10446' },
      { id: '', title: null, url: '["HD10447"]' },
      { id: '', title: null, url: null },
    ]);
  });

  it('keeps a malformed source behind a finding in the same way (review FR3.1)', () => {
    const given = file();
    const [specialist] = given.evidence.specialists;
    const evidence = [{ url: 'ftp://example.org' }, { source: 'SCB', url: 7 }, 'SOU 2026:1'];
    const read = readAnalysis(
      file({
        evidence: {
          status: 'available',
          specialists: [
            { ...specialist, findings: [{ statement: 'S', confidence: 'low', evidence }] },
          ],
        },
      }),
    );
    expect(read.evidence).toMatchObject({
      specialists: [
        {
          findings: [
            {
              evidence: [
                { source: '', excerpt: null, url: 'ftp://example.org' },
                { source: 'SCB', excerpt: null, url: '7' },
                { source: '', excerpt: null, url: 'SOU 2026:1' },
              ],
            },
          ],
        },
      ],
    });
  });

  it.each([null, [], 'text'])('refuses a file that is no analysis at all: %j', (content) => {
    expect(() => readAnalysis(content)).toThrow(FeedFormatError);
  });
});

describe('the index (FR2.2 to FR2.4, FR2.6)', () => {
  it('reads the entries, and which of them have text', () => {
    const older = { id: '2020-01-01-old', hasBody: { sv: false, en: false } };
    expect(readIndex(index(entry(), entry(older)))).toEqual({
      entries: [
        { id: ID, version: VERSION, status: 'published', hasText: true },
        { id: '2020-01-01-old', version: VERSION, status: 'published', hasText: false },
      ],
      faults: [],
    });
  });

  it('keeps the good entries when others are wrong', () => {
    const twice = '2026-12-15-twice';
    const result = readIndex(
      index(
        entry({ id: undefined }),
        'text',
        entry(),
        entry({ id: twice }),
        entry({ id: twice, version: 'f'.repeat(16) }),
        entry({ id: '2026-12-15-bad', status: 'draft' }),
      ),
    );
    expect(result.entries.map(({ id }) => id)).toEqual([ID]);
    expect(result.faults).toEqual([
      { id: '#1', field: 'id' },
      { id: '#2', field: 'entry' },
      { id: twice, field: 'version' },
      { id: '2026-12-15-bad', field: 'status' },
    ]);
  });

  it.each([{ schemaVersion: 2, articles: [] }, { schemaVersion: 1 }, null])(
    'refuses an index that is wrong as a whole: %j',
    (content) => {
      expect(() => readIndex(content)).toThrow(FeedFormatError);
    },
  );
});
