import { describe, expect, it } from 'vitest';
import sampleContent from '../../supabase/migrations/20261215090100_sample_content.sql?raw';
import { isLinkAddress, parseArticleBody, parseInline, plainText } from './articleBody';

/** Every text in the sample content that has paragraphs: the bodies of the articles on the site. */
const sampleBodies = [...sampleContent.matchAll(/'((?:[^']|'')*)'/g)]
  .map((match) => (match[1] ?? '').replaceAll("''", "'").replaceAll('\\n', '\n'))
  .filter((text) => text.includes('\n\n'));

/** The blocks as the site made them before lists and marks existed. */
function blocksBefore(body: string) {
  return body
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      if (block.startsWith('## ')) return block.slice(3).trim();
      if (block.startsWith('> ')) return block.replace(/^>\s?/gm, '').split('\n').join(' ').trim();
      return block.startsWith('![') ? 'figure' : block.replace(/\s*\n\s*/g, ' ');
    });
}

describe('the articles that exist today (FR4.2)', () => {
  it('finds them', () => expect(sampleBodies.length).toBeGreaterThanOrEqual(8));

  it.each(sampleBodies.map((body) => [body.slice(0, 40), body]))(
    '"%s…" is unchanged',
    (_, body) => {
      const blocks = parseArticleBody(body);
      expect(blocks.map((block) => block.kind)).not.toContain('list');
      expect(
        blocks.map((block) =>
          block.kind === 'figure' || block.kind === 'list' ? 'figure' : block.text,
        ),
      ).toEqual(blocksBefore(body));
      for (const block of blocks) {
        const text = block.kind === 'figure' ? block.caption : block.kind !== 'list' && block.text;
        if (text) expect(parseInline(text)).toEqual([text]);
      }
    },
  );
});

describe('lists (FR4.1, FR4.2)', () => {
  it('reads bulleted and numbered lists, also with blank lines between the points', () => {
    expect(
      parseArticleBody('Före\n\n- ett\n- två\n  fortsätter\n\n- tre\n\n3. c\n4. d\n\nEfter'),
    ).toEqual([
      { kind: 'paragraph', text: 'Före' },
      { kind: 'list', ordered: false, start: 1, items: ['ett', 'två fortsätter', 'tre'] },
      { kind: 'list', ordered: true, start: 3, items: ['c', 'd'] },
      { kind: 'paragraph', text: 'Efter' },
    ]);
  });

  it.each(['-5 grader', '1989. Muren föll.', '– Ja, sa hon.'])('"%s" is no list', (text) => {
    expect(parseArticleBody(text)).toEqual([{ kind: 'paragraph', text }]);
  });
});

describe('marks in a text (FR4.2)', () => {
  const link = (href: string, ...children: string[]) => ({ kind: 'link', href, children });
  const em = (...children: unknown[]) => ({ kind: 'em', children });
  const strong = (...children: unknown[]) => ({ kind: 'strong', children });

  it.each([
    ['a **b** c', ['a ', strong('b'), ' c']],
    ['*a* b', [em('a'), ' b']],
    ['***a***', [strong(em('a'))]],
    ['**a *b***', [strong('a ', em('b'))]],
    ['*a **b** c*', [em('a ', strong('b'), ' c')]],
    ['[a (b)](https://example.org/x_(y)).', [link('https://example.org/x_(y)', 'a (b)'), '.']],
    ['**[a](/eu)**', [strong(link('/eu', 'a'))]],
    ['*[a](https://example.org/*)*', [em(link('https://example.org/*', 'a'))]],
  ])('%s', (text, expected) => {
    expect(parseInline(text)).toEqual(expected);
  });

  it.each([
    '5*3*2 = 30',
    '2 * 3 * 4',
    '**öppen',
    '* * *',
    '****',
    '[sic] (och mer)',
    '![a](/b.webp)',
    '<b>x</b>',
  ])('"%s" is shown as written', (text) => expect(parseInline(text)).toEqual([text]));
});

describe('link addresses (FR4.3)', () => {
  it.each([
    'https://example.org',
    'http://example.org/a?b=c#d',
    '/',
    '/eu',
    'mailto:a@example.org',
  ])('allows %s', (address) => expect(isLinkAddress(address)).toBe(true));

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    'data:text/html,x',
    'vbscript:x',
    '//example.org',
    '/\\example.org',
    'https:example.org',
    'https://a b',
    'example.org',
    'mailto:',
    '',
  ])('shows a link to "%s" as written', (address) => {
    expect(isLinkAddress(address)).toBe(false);
    expect(parseInline(`[x](${address})`)).toEqual([`[x](${address})`]);
  });
});

it('gives the words without marks and images, for search engines', () => {
  expect(plainText('## Om *EU*\n\n![a](/a.webp) Bild\n\nEn [länk](/eu).\n\n- **ett**\n- två')).toBe(
    'Om EU En länk. ett två',
  );
});

// A reader's browser must not stop answering because of a text somebody has published. Before the
// fix these took minutes.
it.each([
  ['stars that nothing closes', '*a '],
  ['mixed stars', '*a **b ***c '],
  ['spaces', ' '],
  ['brackets', '[a]('],
])('reads the longest allowed text of %s quickly', (_, part) => {
  const body = `x${part.repeat(Math.ceil(200_000 / part.length))}x`;
  const start = performance.now();
  plainText(body);
  expect(performance.now() - start).toBeLessThan(2_000);
});
