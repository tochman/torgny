// The guidebook and the films for writers say what the tool, the e-mails and the database say, and the page says what
// the files are (US-0214 FR5.2, NFR4). When a test here fails, docs/guide/README.md says how the guide is made again.
import { readFileSync, statSync } from 'node:fs';
import { renderHook } from '@testing-library/react';
import entry from '../../supabase/migrations/20261231100000_contributor_entry.sql?raw';
import decisions from '../../supabase/migrations/20261231110000_contributor_decisions.sql?raw';
import pictures from '../../supabase/migrations/20261231120000_contributor_pictures.sql?raw';
import afterwards from '../../supabase/migrations/20261231130000_after_the_decision.sql?raw';
import leaving from '../../supabase/migrations/20261231140000_leaving.sql?raw';
import changes from '../../supabase/migrations/20270101090000_published_changes.sql?raw';
import passwordRules from '../../supabase/functions/_shared/passwordRules.ts?raw';
import { invitationMail } from '../../supabase/functions/_shared/accessMail';
import type { Mail } from '../../supabase/functions/_shared/mailer';
import { toTextMail } from '../../supabase/functions/_shared/textMail';
import guide from '../../docs/guide/guide.html?raw';
import { FILM_SECONDS, GUIDE_MB, GUIDE_URL } from '../components/guideFiles';
import { MAX_FILE_BYTES, MAX_SIDE } from '../editorial/imageFile';
import { type TextKey, useTexts } from '../editorial/texts';
import { sv } from '../i18n/dictionaries';

const page = new DOMParser().parseFromString(guide, 'text/html');
const words = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();
const marked = (attribute: string) =>
  [...page.querySelectorAll(`[${attribute}]`)].map((element) => ({
    name: element.getAttribute(attribute) ?? '',
    element,
    says: words(element.textContent),
  }));

/** The number in the place that the pattern finds. Fails when the place has changed, so that it is looked at again. */
function found(source: string, pattern: RegExp): number {
  const number = pattern.exec(source)?.[1];
  if (number === undefined) throw new Error(`Nothing matches ${pattern}`);
  return Number(number);
}

const LIMITS: Record<string, number> = {
  headline: found(entry, /char_length\(n\.headline\) > (\d+)/),
  standfirst: found(entry, /char_length\(n\.standfirst\) > (\d+)/),
  body: found(entry, /char_length\(n\.body\) > (\d+)/),
  explanation: found(changes, /'explanation', p_change\.explanation, (\d+)\)/),
  comment: found(decisions, /char_length\(v_comment\) > (\d+)/),
  'lead-alt': found(pictures, /char_length\(n\.lead_image_alt\) > (\d+)/),
  'lead-credit': found(pictures, /char_length\(n\.lead_image_credit\) > (\d+)/),
  'pictures-text': found(pictures, />= (\d+) then 'text_full'/),
  'pictures-day': found(pictures, />= (\d+) then 'day_full'/),
  'picture-mb': MAX_FILE_BYTES / 1024 / 1024,
  'picture-side': MAX_SIDE,
  'password-min': found(passwordRules, /MIN_PASSWORD_CHARACTERS = (\d+)/),
  'password-max': found(passwordRules, /MAX_PASSWORD_BYTES = (\d+)/),
  'invitation-days': found(
    entry,
    /'invitation', p_contributor\.id, now\(\) \+ interval '(\d+) days'/,
  ),
  'password-hours': found(entry, /clock_timestamp\(\) \+ interval '(\d+) hour'/),
  'password-mails': found(entry, />= (\d+) or \(select count\(\*\) from editorial\.code_mails/),
  'password-mails-all': found(entry, /where purpose = 'password'\) >= (\d+) then/),
  'editor-mails': found(afterwards, /c_submitted_by_one constant \w+ := (\d+)/),
  'leaving-days': found(leaving, /p_removed_at \+ interval '(\d+) days'/),
  'declined-months': found(leaving, /p_time \+ interval '(\d+) months'/),
  'person-months': found(leaving, /p_time \+ interval '(\d+) months'/),
};

const told = (kind: Parameters<typeof toTextMail>[0]['kind']): Mail =>
  toTextMail({
    id: '1',
    kind,
    textId: '2',
    language: 'sv',
    recipient: 'nils@example.org',
    headline: 'Biblioteket är mer än böcker',
    contributorName: null,
    publishAt: '2027-01-15T07:00:00Z',
    articleAddress: '/articles/biblioteket',
  });
const MAILS: Record<string, Mail> = {
  invitation: invitationMail(
    { mail: 'link', name: 'Nils Prov', email: 'nils@example.org', language: 'sv' },
    '…',
  ),
  returned: told('returned'),
  declined: told('declined'),
  time_set: told('time_set'),
  time_changed: told('time_changed'),
  published: told('published'),
  not_published: told('not_published'),
};

describe('the guidebook', () => {
  it('has the same labels as the tool and the site', () => {
    const { text } = renderHook(() => useTexts()).result.current;
    const labels = marked('data-t');
    expect(labels.length).toBeGreaterThan(40);
    for (const { name, says } of labels) {
      const now = name in sv ? sv[name as keyof typeof sv] : text(name as TextKey);
      expect({ name, says }).toEqual({ name, says: words(now) });
    }
  });

  it('has the same limits and times as the code and the database', () => {
    const limits = marked('data-n');
    for (const { name, says } of limits) {
      const number = says.toLowerCase() === 'en' ? 1 : Number(says.replace(/\D/g, ''));
      expect({ name, number }).toEqual({ name, number: LIMITS[name] });
    }
    expect(new Set(limits.map(({ name }) => name))).toEqual(new Set(Object.keys(LIMITS)));
  });

  it('shows the e-mails with their own words', () => {
    const mails = marked('data-mail');
    expect(mails.map(({ name }) => name)).toEqual(Object.keys(MAILS));
    for (const { name, element } of mails) {
      const { subject, text } = MAILS[name]!;
      const [first, ...rest] = [...element.querySelectorAll('p')].map((p) => words(p.textContent));
      expect(first).toBe(subject);
      // An address is cut short with "…".
      for (const paragraph of rest) expect(words(text)).toContain(paragraph.replace(/ ?…$/, ''));
    }
  });

  it('has the right page numbers in the table of contents', () => {
    const pages = [...page.querySelectorAll('section.p')];
    const lines = [...page.querySelectorAll('.toc a')];
    expect(lines).toHaveLength(11);
    for (const line of lines) {
      const chapter = page.querySelector(line.getAttribute('href') ?? '');
      const [number, title, at] = [...line.children].map((part) => part.textContent);
      expect(words(chapter?.querySelector('h2')?.textContent ?? '')).toBe(`${number}. ${title}`);
      expect(pages.indexOf(chapter as Element) + 1).toBe(Number(at));
    }
  });
});

describe('the files on the site', () => {
  const MB = 1_000_000;

  it('has the guidebook, with the size that the page says', () => {
    const { size } = statSync(`public${GUIDE_URL}`);
    expect(size).toBeLessThanOrEqual(10 * MB);
    expect(Math.round(size / MB)).toBe(GUIDE_MB);
  });

  it.each(FILM_SECONDS.map((seconds, index) => [index + 1, seconds] as const))(
    'has film %i, with the length that the page says',
    (film, seconds) => {
      const path = `public/guide/film-${film}`;
      const file = readFileSync(`${path}.mp4`);
      expect(file.length).toBeLessThanOrEqual(15 * MB);
      // The film's own header (version 0): the time scale and then the length, counted in it.
      const header = file.indexOf('mvhd');
      const length = file.readUInt32BE(header + 20) / file.readUInt32BE(header + 16);
      expect(Math.round(length)).toBe(seconds);
      expect(length).toBeGreaterThanOrEqual(40);
      expect(length).toBeLessThanOrEqual(75);
      // The header comes first, so that the film starts before all of it is fetched.
      expect(header).toBeLessThan(file.indexOf('mdat'));

      expect(statSync(`${path}.webp`).size).toBeGreaterThan(0);
      for (const language of ['sv', 'en']) {
        expect(readFileSync(`${path}.${language}.vtt`, 'utf8')).toMatch(/^WEBVTT\n\n00:/);
      }
    },
  );
});
