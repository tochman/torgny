import { describe, expect, it } from 'vitest';
import { isSafeAddress } from './article';
import { parseAnalysisInline, parseAnalysisText, plainAnalysisText } from './analysisText';

describe('the text of an analysis (FR5.5)', () => {
  it('reads headings that stand right above their text, as the source writes them', () => {
    const body =
      '## Vad som hände\n\n### Ingress\nEn ledamot frågar.\nHon vill ha svar.\n\nNytt stycke.';
    expect(parseAnalysisText(body)).toEqual([
      { kind: 'heading', level: 2, text: 'Vad som hände' },
      { kind: 'heading', level: 3, text: 'Ingress' },
      { kind: 'paragraph', text: 'En ledamot frågar. Hon vill ha svar.' },
      { kind: 'paragraph', text: 'Nytt stycke.' },
    ]);
  });

  it('reads lists, also with empty lines between the points', () => {
    expect(
      parseAnalysisText('Så här:\n- Ett\n- Två\n  som går vidare\n\n- Tre\n3. Trea\n4. Fyra'),
    ).toEqual([
      { kind: 'paragraph', text: 'Så här:' },
      { kind: 'list', ordered: false, start: 1, items: ['Ett', 'Två som går vidare', 'Tre'] },
      { kind: 'list', ordered: true, start: 3, items: ['Trea', 'Fyra'] },
    ]);
  });

  it('reads tables, and gives every row as many cells as the header', () => {
    const body = '| Ikon | Vad |\n|---|:---:|\n| A | b \\| c |\n| bara en |\n| 1 | 2 | 3 |\nEfter.';
    expect(parseAnalysisText(body)).toEqual([
      {
        kind: 'table',
        header: ['Ikon', 'Vad'],
        rows: [
          ['A', 'b | c'],
          ['bara en', ''],
          ['1', '2'],
        ],
      },
      { kind: 'paragraph', text: 'Efter.' },
    ]);
    // A line that only looks like a table stays text.
    expect(parseAnalysisText('ja | nej\nkanske')).toEqual([
      { kind: 'paragraph', text: 'ja | nej kanske' },
    ]);
  });

  it('reads quotes, and leaves out lines that only divide', () => {
    expect(parseAnalysisText('> Ett\n> citat\n\n---\n\nText')).toEqual([
      { kind: 'quote', text: 'Ett citat' },
      { kind: 'paragraph', text: 'Text' },
    ]);
  });

  it('keeps https links, and only the words of all others', () => {
    expect(
      parseAnalysisInline(
        '[a](https://x.se/1 "titel") [b](#rm-risk) [c](javascript:alert(1)) [d](http://x.se) [e](/eu) ![f](https://x.se/f.png)',
      ),
    ).toEqual([{ kind: 'link', href: 'https://x.se/1', children: ['a'] }, ' b c d e f']);
    expect(['https://x.se', 'HTTPS://x.se/a?b=c'].every(isSafeAddress)).toBe(true);
    expect(['http://x.se', '//x.se', 'data:text/html,x', 'https://'].some(isSafeAddress)).toBe(
      false,
    );
  });

  it('reads bold, italics and code, and leaves HTML as text', () => {
    expect(parseAnalysisInline('**Fet** *kursiv* `dok_id` <b onclick="x()">html</b>')).toEqual([
      { kind: 'strong', children: ['Fet'] },
      ' ',
      { kind: 'em', children: ['kursiv'] },
      ' ',
      { kind: 'code', text: 'dok_id' },
      ' <b onclick="x()">html</b>',
    ]);
  });

  it('gives the running text without marks, for a description (review FR4.4)', () => {
    const body = '# Titel\n**En** [länk](#a) och `kod`.\n\n| a | b |\n|---|---|\n\n- Punkt';
    expect(plainAnalysisText(body)).toBe('En länk och kod. Punkt');
  });

  it('reads an empty text, and a long and hostile one without stopping', () => {
    expect(parseAnalysisText('')).toEqual([]);
    const started = Date.now();
    for (const piece of ['[', '|-', '(', '*', '`', '[a](', '# ']) {
      for (const block of parseAnalysisText(piece.repeat(20_000)))
        if (block.kind === 'paragraph' || block.kind === 'heading') parseAnalysisInline(block.text);
    }
    expect(Date.now() - started).toBeLessThan(5_000);
  });
});
