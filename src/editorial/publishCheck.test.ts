import { describe, expect, it } from 'vitest';
import databaseTest from '../../supabase/tests/editor_tool.test.sql?raw';
import type { ArticleContent } from './model';
import { imagesWithoutCredit, publishProblems } from './publishCheck';
import { makeContent } from '../test/editorialFactories';

// The cases are read from the database test, so that both checks are tested with the same ones.
const base = JSON.parse(
  /create temp table publish_base as select\s+'(.+)'::jsonb/.exec(databaseTest)?.[1] ?? '',
);
const cases = [...databaseTest.matchAll(/^ {2}\('([^']+)', '(\{.*\})', '([^']*)'\)[,;]$/gm)].map(
  ([, name = '', changes = '', problems = '']) => ({ name, changes, problems }),
);

function contentOf(row: Record<string, unknown>): ArticleContent {
  return makeContent({
    headline: (row.headline as string | null) ?? '',
    body: (row.body as string | null) ?? '',
    language: (row.language as 'sv' | null) ?? '',
    contributorId: (row.contributor_id as string | null) ?? '',
    sections: row.sections as ArticleContent['sections'],
    leadImageUrl: (row.lead_image_url as string | null) ?? '',
    leadImageAlt: (row.lead_image_alt as string | null) ?? '',
  });
}

describe('what stops a publication (FR5.3, FR7.1), the same cases as in the database', () => {
  it('finds the cases', () => expect(cases).toHaveLength(19));

  it.each(cases)('$name', ({ changes, problems }) => {
    const content = contentOf({ ...base, ...JSON.parse(changes) });
    const found = publishProblems(content).map(({ field, reason, detail }) =>
      [field, reason, detail].filter((part) => part !== undefined).join(' '),
    );
    expect(found.join('; ')).toBe(problems);
  });
});

it('does not check what comes from the source when an analysis is published (review FR4.3, FR4.5)', () => {
  const content = makeContent({ headline: '', body: '![](/a.webp)', contributorId: '' });
  expect(publishProblems(content)).not.toEqual([]);
  expect(publishProblems(content, true)).toEqual([]);
  expect(publishProblems(makeContent({ sections: [] }), true)).toEqual([
    { field: 'sections', reason: 'missing', detail: undefined },
  ]);
  expect(imagesWithoutCredit(content, true)).toBe(0);
});

it('stops a picture that belongs to another text, but not a link to one (pictures BR2.6)', () => {
  const own = '/bilder/t-1/8f0e1c52-3b7a-4d7e-9a51-0c2f6d9b1e34.webp';
  const other = '/bilder/t-2/8f0e1c52-3b7a-4d7e-9a51-0c2f6d9b1e34.webp';
  const found = (part: Partial<ArticleContent>, analysis = false) =>
    publishProblems(makeContent(part), analysis, 't-1');
  expect(found({ body: `![a](${own})`, leadImageUrl: own, leadImageAlt: 'a' })).toEqual([]);
  expect(found({ body: `Se [bilden](${other}).` })).toEqual([]);
  expect(
    found({ body: `![a](${other})`, leadImageUrl: other, leadImageAlt: 'a' }).map(
      ({ field, reason }) => [field, reason],
    ),
  ).toEqual([
    ['body', 'image_belongs_elsewhere'],
    ['lead_image_url', 'image_belongs_elsewhere'],
  ]);
});

it('counts images without a photo credit, which do not stop anything (FR5.3)', () => {
  const body = '![a](/a.webp) Text | Foto: X\n\n![b](/b.webp) Text\n\nEtt stycke';
  expect(imagesWithoutCredit(makeContent({ body }))).toBe(1);
  expect(imagesWithoutCredit(makeContent({ body, leadImageUrl: '/c.webp' }))).toBe(2);
  expect(imagesWithoutCredit(makeContent({ leadImageUrl: '/c.webp', leadImageCredit: 'X' }))).toBe(
    0,
  );
});
