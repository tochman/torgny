import { describe, expect, it } from 'vitest';
import { parseArticleBody, parseInline } from '../domain/articleBody';
import {
  type TextEdit,
  applyEdit,
  completeAddress,
  insertImage,
  insertLink,
  linkAtSelection,
  toggleInline,
  toggleLines,
} from './formatting';

/** "en [bra] dag": the brackets ‹ › show what is selected. */
function read(marked: string) {
  const start = marked.indexOf('‹');
  const end = marked.indexOf('›') - 1;
  return { text: marked.replace(/[‹›]/g, ''), selection: { start, end } };
}

function show(text: string, edit: TextEdit): string {
  const result = applyEdit(text, edit);
  const { start, end } = edit.selection;
  return `${result.slice(0, start)}‹${result.slice(start, end)}›${result.slice(end)}`;
}

describe('bold and italics (FR4.1)', () => {
  it.each([
    ['en ‹bra› dag', 'bold', 'en **‹bra›** dag'],
    ['en ‹bra › dag', 'bold', 'en **‹bra›**  dag'],
    ['en **‹bra›** dag', 'bold', 'en ‹bra› dag'],
    ['en ‹**bra**› dag', 'bold', 'en ‹bra› dag'],
    ['en ‹bra› dag', 'italic', 'en *‹bra›* dag'],
    ['en **‹bra›** dag', 'italic', 'en ***‹bra›*** dag'],
    ['en ***‹bra›*** dag', 'italic', 'en **‹bra›** dag'],
    ['en ***‹bra›*** dag', 'bold', 'en *‹bra›* dag'],
    ['en ‹›dag', 'bold', 'en **‹›**dag'],
    ['en **‹›**dag', 'bold', 'en ‹›dag'],
    ['‹- ett\n- två›', 'bold', '‹- **ett**\n- **två**›'],
    ['‹- **ett**\n- **två**›', 'bold', '‹- ett\n- två›'],
    ['‹Ett\n\nTvå›', 'italic', '‹*Ett*\n\n*Två*›'],
  ] as const)('%j, %s: %j', (before, format, after) => {
    const { text, selection } = read(before);
    expect(show(text, toggleInline(text, selection, format))).toBe(after);
  });
});

describe('subheading, quote and lists (FR4.1)', () => {
  it.each([
    ['Ett\n\nTv‹›å\n\nTre', 'heading', 'Ett\n\n## Två‹›\n\nTre'],
    ['Ett\nTv‹›å\nTre', 'heading', 'Ett\n\n## Två‹›\n\nTre'],
    ['## Tv‹›å', 'heading', 'Två‹›'],
    ['- Tv‹›å', 'quote', '> Två‹›'],
    ['‹Ett\nTvå›', 'quote', '> Ett\n> Två‹›'],
    ['‹Ett\n\nTvå›\n\nEfter', 'bullets', '- Ett\n- Två‹›\n\nEfter'],
    ['Före\n‹Ett\nTvå›', 'numbers', 'Före\n\n1. Ett\n2. Två‹›'],
    ['1. Ett\nTv‹›å', 'numbers', '1. Ett\n2. Två‹›'],
    ['‹1. Ett\n2. Två›', 'bullets', '- Ett\n- Två‹›'],
    ['‹- Ett\n- Två›', 'bullets', 'Ett\nTvå‹›'],
    ['‹›', 'bullets', '- ‹›'],
    ['Ett\n\n‹›', 'numbers', 'Ett\n\n1. ‹›'],
  ] as const)('%j, %s: %j', (before, format, after) => {
    const { text, selection } = read(before);
    expect(show(text, toggleLines(text, selection, format))).toBe(after);
  });
});

describe('links (FR4.1, FR4.3)', () => {
  it('replaces the selection with a link that readers see', () => {
    const { text, selection } = read('Läs ‹mer› här');
    const result = applyEdit(text, insertLink(selection, 'mer [x]', 'https://example.org/a_(b)'));
    expect(result).toBe('Läs [mer x](https://example.org/a_%28b%29) här');
    expect(parseInline(result)).toHaveLength(3);
  });

  it('finds the link that the cursor is in, but not an image', () => {
    const { text, selection } = read('Läs [m‹›er](/eu) här');
    expect(linkAtSelection(text, selection)).toEqual({
      start: 4,
      end: 14,
      label: 'mer',
      address: '/eu',
    });
    expect(linkAtSelection('![a](/b.webp)', { start: 3, end: 3 })).toBeNull();
    expect(linkAtSelection('[a](/b) text', { start: 9, end: 9 })).toBeNull();
  });

  it.each([
    ['torgny.com/eu', 'https://torgny.com/eu'],
    [' anna@example.org ', 'mailto:anna@example.org'],
    ['/eu', '/eu'],
    ['https://example.org', 'https://example.org'],
    ['javascript:alert(1)', 'javascript:alert(1)'],
  ])('completes "%s" to "%s"', (written, address) =>
    expect(completeAddress(written)).toBe(address),
  );
});

describe('images in the text (FR4.1, FR5.1)', () => {
  const image = { url: '/a.webp', alt: 'En [bild]', caption: 'Text | mer', credit: 'Foto: X' };
  const figure = {
    kind: 'figure',
    src: '/a.webp',
    alt: 'En (bild)',
    caption: 'Text / mer',
    credit: 'Foto: X',
  };

  it.each([
    ['Ett st‹›ycke.\n\nTvå.', ['paragraph', 'figure', 'paragraph']],
    ['‹›Ett.\n\nTvå.', ['figure', 'paragraph', 'paragraph']],
    ['Ett.\n\n‹›Två.', ['paragraph', 'figure', 'paragraph']],
    ['Ett.\n\nTvå.‹›', ['paragraph', 'paragraph', 'figure']],
    ['‹›', ['figure']],
  ])('%j: a block of its own', (before, kinds) => {
    const { text, selection } = read(before);
    const blocks = parseArticleBody(applyEdit(text, insertImage(text, selection, image)));
    expect(blocks.map((block) => block.kind)).toEqual(kinds);
    expect(blocks).toContainEqual(figure);
  });

  it('can have a credit without a caption', () => {
    const edit = insertImage('', { start: 0, end: 0 }, { ...image, caption: '' });
    expect(parseArticleBody(edit.insert)).toEqual([
      { kind: 'figure', src: '/a.webp', alt: 'En (bild)', credit: 'Foto: X' },
    ]);
  });

  it('links the credit of an image from Commons to its page there (commons FR3.4)', () => {
    const sourceUrl = 'https://commons.wikimedia.org/wiki/File:A_(b).jpg';
    const edit = insertImage(
      '',
      { start: 0, end: 0 },
      { ...image, caption: '', credit: 'Foto: [X]', sourceUrl },
    );
    expect(edit.insert).toContain(
      '| [Foto: X](https://commons.wikimedia.org/wiki/File:A_%28b%29.jpg)',
    );
    expect(parseArticleBody(edit.insert)).toEqual([
      {
        kind: 'figure',
        src: '/a.webp',
        alt: 'En (bild)',
        credit: 'Foto: X',
        creditUrl: 'https://commons.wikimedia.org/wiki/File:A_%28b%29.jpg',
      },
    ]);
  });

  it('reads a credit written before as it always has, also one that looks like another link (commons NFR7)', () => {
    expect(parseArticleBody('![A](/a.webp) Text | [Foto: X](https://example.org/x)')).toEqual([
      {
        kind: 'figure',
        src: '/a.webp',
        alt: 'A',
        caption: 'Text',
        credit: '[Foto: X](https://example.org/x)',
      },
    ]);
  });
});
