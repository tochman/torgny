import { describe, expect, it } from 'vitest';
import { makeContent, makeEditorialContributor, makeListItem } from '../test/editorialFactories';
import { type RestoreOptions, diffText, restoredContent } from './versions';

/** The comparison on one line: [-only before-] and {+only after+}. */
const marked = (before: string, after: string) =>
  diffText(before, after)
    .map(({ kind, text }) =>
      kind === 'removed' ? `[-${text}-]` : kind === 'added' ? `{+${text}+}` : text,
    )
    .join('');

describe('what differs between two texts (US-0609 FR2.2)', () => {
  it.each([
    ['a changed word', 'En gammal text.', 'En ny text.', 'En[- gammal-]{+ ny+} text.'],
    ['words put first', 'rubrik här', 'En rubrik här', '{+En+} rubrik här'],
    ['words put last', 'En rubrik', 'En rubrik nu', 'En rubrik{+ nu+}'],
    [
      'only the paragraph that changed',
      'Första.\n\nAndra stycket.\n\nTredje.',
      'Första.\n\nAndra nya stycket.\n\nTredje.',
      'Första.\n\nAndra{+ nya+} stycket.\n\nTredje.',
    ],
    ['a removed paragraph', 'Ett.\n\nTvå.\n\nTre.', 'Ett.\n\nTre.', 'Ett.\n\n[-Två.\n\n-]Tre.'],
    ['a new line break', 'Ett två', 'Ett\n\ntvå', 'Ett[- två-]{+\n\ntvå+}'],
    ['equal texts', 'Samma.\n\nText.', 'Samma.\n\nText.', 'Samma.\n\nText.'],
    ['nothing before', '', 'Ny.', '{+Ny.+}'],
    ['nothing after', 'Borta.', '', '[-Borta.-]'],
    ['two empty texts', '', '', ''],
  ])('marks %s', (_, before, after, expected) => {
    expect(marked(before, after)).toBe(expected);
  });

  it.each([5_000, 20_000])('compares two entirely different texts of %i words (NFR4)', (length) => {
    const text = (word: string) => Array.from({ length }, (_, n) => `${word}${n}`).join(' ');
    const before = text('a');
    const pieces = diffText(before, text('b'));
    expect(pieces.map(({ kind }) => kind)).toEqual(['removed', 'added']);
    expect(pieces[0]?.text).toBe(before);
  });
});

describe('what goes back in the form (US-0609 FR3.3, FR3.4)', () => {
  const options = (overrides: Partial<RestoreOptions> = {}): RestoreOptions => ({
    contributors: [makeEditorialContributor()],
    pairs: [makeListItem({ id: 'p-1', state: 'published' })],
    formatLocked: false,
    ...overrides,
  });

  it('takes everything from the version except the address and the label, and says so', () => {
    const version = makeContent({ headline: 'Förr', slug: 'forr', topic: 'Energi' });
    const current = makeContent({ headline: 'Nu', slug: 'nu', origin: 'contributor' });
    expect(restoredContent(version, current, options())).toEqual({
      content: { ...version, slug: 'nu', origin: 'contributor' },
      kept: ['slug', 'origin'],
      emptied: [],
    });
  });

  it('keeps a locked format, and the other side with it', () => {
    const version = makeContent({ format: 'opposing_view', pairedArticleId: 'p-9' });
    const current = makeContent({ format: 'analysis' });
    expect(restoredContent(version, current, options({ formatLocked: true }))).toMatchObject({
      content: { format: 'analysis', pairedArticleId: '' },
      kept: ['format'],
      emptied: [],
    });
  });

  it('puts back a pair that can be chosen, and leaves out what is gone', () => {
    const version = makeContent({ format: 'opposing_view', pairedArticleId: 'p-1' });
    expect(restoredContent(version, makeContent(), options())).toMatchObject({
      content: { format: 'opposing_view', pairedArticleId: 'p-1' },
      emptied: [],
    });
    const gone = { ...version, pairedArticleId: 'p-9', contributorId: 'c-9' };
    expect(restoredContent(gone, makeContent(), options())).toMatchObject({
      content: { pairedArticleId: '', contributorId: '' },
      emptied: ['contributorId', 'pairedArticleId'],
    });
  });

  it('has no other side when the version had another format', () => {
    const current = makeContent({ format: 'opposing_view', pairedArticleId: 'p-1' });
    expect(restoredContent(makeContent(), current, options())).toMatchObject({
      content: { format: 'editorial', pairedArticleId: '' },
      emptied: [],
    });
  });

  it('keeps the contributor of the version when the contributors are not known', () => {
    const version = makeContent({ contributorId: 'c-9' });
    expect(restoredContent(version, makeContent(), options({ contributors: null }))).toMatchObject({
      content: { contributorId: 'c-9' },
      emptied: [],
    });
  });
});
