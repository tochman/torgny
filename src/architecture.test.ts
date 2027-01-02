// FR3.4: no module outside src/resources/ may import Supabase or the Supabase client.
// A second check beside the ESLint no-restricted-imports rule.
import { describe, expect, it } from 'vitest';
import {
  ATTITUDE_STEPS,
  PARTIES,
  PARTY_NAMES,
  STEP_WORDS,
} from '../supabase/functions/_shared/partyAttitudes';

// Every TypeScript source under src/, loaded as raw text by Vite at test time.
const sources = import.meta.glob<string>(['./**/*.ts', './**/*.tsx'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

const FORBIDDEN_IMPORT =
  /(?:import|export)\s[^;]*?from\s*['"]([^'"]*(?:@supabase\/[^'"]*|(?:supabase|editorial)Client[^'"]*))['"]|import\(\s*['"]([^'"]*(?:@supabase\/[^'"]*|(?:supabase|editorial)Client[^'"]*))['"]\s*\)/g;

function findForbiddenImports(source: string): string[] {
  return [...source.matchAll(FORBIDDEN_IMPORT)].map((match) => match[1] ?? match[2] ?? '');
}

describe('architecture: resource pattern (FR3.3, FR3.4)', () => {
  it('detects forbidden imports in a sample source', () => {
    expect(findForbiddenImports("import { createClient } from '@supabase/supabase-js';")).toEqual([
      '@supabase/supabase-js',
    ]);
    expect(
      findForbiddenImports("import { getSupabaseClient } from '../resources/supabaseClient';"),
    ).toHaveLength(1);
    expect(
      findForbiddenImports("const m = await import('../resources/supabaseClient');"),
    ).toHaveLength(1);
    expect(findForbiddenImports("import { useArticle } from '../resources/useArticle';")).toEqual(
      [],
    );
  });

  it('scans the application sources', () => {
    expect(Object.keys(sources)).toContain('./resources/supabaseClient.ts');
    expect(Object.keys(sources).length).toBeGreaterThan(5);
  });

  it('no file outside src/resources/ imports Supabase or supabaseClient', () => {
    const offenders = Object.entries(sources)
      .filter(([path]) => !path.startsWith('./resources/'))
      .filter(([path]) => path !== './architecture.test.ts')
      .flatMap(([path, source]) =>
        findForbiddenImports(source).map((specifier) => `${path} imports ${specifier}`),
      );

    expect(offenders).toEqual([]);
  });
});

// Editor tool NFR2: what readers load never contains the tool. Code under src/editorial/ and the
// resource modules that belong to it are only reached through one delayed import.
describe('architecture: the editor tool is loaded on demand', () => {
  const isTool = (path: string) =>
    path.startsWith('./editorial/') ||
    /^\.\/resources\/(?:editorial|contributorResource|accessResource)/.test(path);
  const isTest = (path: string) => path.startsWith('./test/') || /\.test\.tsx?$/.test(path);
  const publicSources = Object.entries(sources).filter(([path]) => !isTool(path) && !isTest(path));
  const TOOL_MODULE =
    /['"][^'"\n]*\/(?:editorial\/|editorial(?:Client|Resource|Calls)|contributorResource|accessResource)[^'"\n]*['"]/g;

  it('no public module imports it, except the delayed import in App.tsx', () => {
    expect(publicSources.length).toBeGreaterThan(20);
    const mentions = publicSources.flatMap(([path, source]) =>
      [...source.matchAll(TOOL_MODULE)].map((match) => `${path}: ${match[0]}`),
    );
    expect(mentions).toEqual(["./app/App.tsx: '../editorial/EditorialApp'"]);
    expect(sources['./app/App.tsx']).toContain("import('../editorial/EditorialApp')");
  });

  /** Every module that comes along when `path` is loaded, without those that it loads on demand. */
  const loadedWith = (path: string, found = new Set<string>()): Set<string> => {
    found.add(path);
    for (const [, specifier = ''] of (sources[path] ?? '').matchAll(
      /(?:from|import)\s*'(\.[^']+)'/g,
    )) {
      const { pathname } = new URL(specifier, `file:///${path.slice(2)}`);
      const next = [`.${pathname}.ts`, `.${pathname}.tsx`].find((file) => file in sources);
      if (next && !found.has(next)) loadedWith(next, found);
    }
    return found;
  };

  it('contributors never load the pages for editors, or the other way round (writing NFR8.3)', () => {
    const entrance = [...loadedWith('./editorial/EditorialApp.tsx')];
    const forContributors = [...loadedWith('./editorial/ContributorPages.tsx')];
    const forEditors = [...loadedWith('./editorial/EditorPages.tsx')];
    const contributorsOwn = [
      ...['MyTextsPage', 'WriteTextPage', 'ContributorPages', 'ChangeTextPage', 'KeptChange'],
    ];
    const editorsOwn = [
      ...['EditorPages', 'ArticleEditPage', 'ArticleListPage', 'ContributorsPage', 'ReportsPage'],
      ...['AnalysesPage', 'AttitudesPage', 'InboxPage', 'SubmissionPanel', 'AccessSection'],
      'ReviewChangePage',
    ];
    const named = (names: string[]) => names.map((name) => `./editorial/${name}.tsx`);
    expect(forContributors).toEqual(expect.arrayContaining(named(contributorsOwn)));
    expect(forEditors).toEqual(expect.arrayContaining(named(editorsOwn)));
    expect(forContributors.filter((path) => named(editorsOwn).includes(path))).toEqual([]);
    expect(forEditors.filter((path) => named(contributorsOwn).includes(path))).toEqual([]);
    expect(
      entrance.filter((path) => named([...editorsOwn, ...contributorsOwn]).includes(path)),
    ).toEqual([]);
  });

  it('no public page carries the terms for contributors but their own, which has no code of the tool (entry NFR8.4, NFR8.5)', () => {
    const terms = './domain/contributorTerms.ts';
    const front = [...loadedWith('./app/App.tsx')];
    expect(front).toContain('./pages/HomePage.tsx');
    expect(front).not.toContain(terms);
    const page = [...loadedWith('./pages/ContributorTermsPage.tsx')];
    expect(page).toContain(terms);
    expect(page.filter(isTool)).toEqual([]);
  });

  it('no other public page carries the privacy policy (leaving NFR8.9)', () => {
    const policy = './domain/privacyPolicy.ts';
    expect([...loadedWith('./app/App.tsx')]).not.toContain(policy);
    const page = [...loadedWith('./pages/PrivacyPage.tsx')];
    expect(page).toContain(policy);
    expect(page.filter(isTool)).toEqual([]);
  });

  it('nothing in the site imports the AI library, which belongs to a function (drafts NFR3, NFR6)', () => {
    const users = Object.entries(sources)
      .filter(([path]) => path !== './architecture.test.ts')
      .filter(([, source]) => /@anthropic-ai|claudeWriter|draftHandler/.test(source))
      .map(([path]) => path);
    expect(users).toEqual([]);
  });

  it('only the tool uses the parties and the scale for the attitudes to them (attitudes FR5.3)', () => {
    const users = Object.entries(sources)
      .filter(([path, source]) => !isTest(path) && source.includes('partyAttitudes'))
      .map(([path]) => path);
    expect(users).toContain('./editorial/attitudesModel.ts');
    expect(users.filter((path) => !path.startsWith('./editorial/'))).toEqual([]);
  });

  it('only the tool imports the full Supabase client', () => {
    const users = Object.entries(sources)
      .filter(([path]) => !isTest(path))
      .filter(([, source]) => source.includes('@supabase/supabase-js'))
      .map(([path]) => path);
    expect(users).toEqual(['./resources/editorialClient.ts']);
  });
});

// US-1014: what is measured can be seen in one file, and no public page is left out.
describe('architecture: visits are measured in one place', () => {
  const isTest = (path: string) => path.startsWith('./test/') || /\.test\.tsx?$/.test(path);

  it('only analytics.ts talks to Google (C1)', () => {
    const users = Object.entries(sources)
      .filter(([path, source]) => !isTest(path) && /googletagmanager|gtag|dataLayer/.test(source))
      .map(([path]) => path);
    expect(users).toEqual(['./lib/analytics.ts']);
  });

  it('every public page is counted, but not the one for an address that does not exist (FR3.1, FR4.6)', () => {
    const pages = Object.keys(sources).filter((path) => /^\.\/pages\/\w+Page\.tsx$/.test(path));
    const isCounted = (path: string) => /\busePublicPage\(\{/.test(sources[path] ?? '');
    expect(pages.length).toBeGreaterThan(11);
    expect(pages.filter((path) => !isCounted(path))).toEqual(['./pages/NotFoundPage.tsx']);
  });

  it('the tool is never counted (FR4.3)', () => {
    const users = Object.entries(sources)
      .filter(([path]) => path.startsWith('./editorial/'))
      .filter(([, source]) => /usePublicPage|lib\/analytics|statisticsChoice/.test(source))
      .map(([path]) => path);
    expect(users).toEqual([]);
  });
});

// The repository is public, and what Torgny's attitude to a party is must not stand in it (attitudes
// FR5.3). The parties and the scale may, but never a party together with a step.
describe("architecture: Torgny's attitudes to the parties are not in the source code", () => {
  const published = import.meta.glob<string>(
    ['../supabase/functions/**/*.ts', '../supabase/migrations/*.sql', '../supabase/seed.sql'],
    { query: '?raw', import: 'default', eager: true },
  );
  const isTest = (path: string) =>
    path.startsWith('./test/') || /\.test\.tsx?$|\/draftTestData\.ts$/.test(path);

  const LANGUAGES = ['sv', 'en'] as const;
  const names = LANGUAGES.flatMap((language) =>
    Object.values(PARTY_NAMES[language]).map((name) => name.split(' (')[0] ?? name),
  );
  const words = LANGUAGES.flatMap((language) => Object.values(STEP_WORDS[language]));
  // The longest first, so that the whole of it is matched.
  const anyOf = (list: readonly string[]) =>
    `(?<![\\p{L}\\p{N}_])(?:${[...list].sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}\\p{N}_])`;
  const party = anyOf([...PARTIES, ...names]);
  const step = anyOf([...ATTITUDE_STEPS, ...words]);
  // What stands between them when one is given to the other: "S: 'x'", "['S', 'x']", "S = x", "x to S".
  const between = `(?:\\s*\\([^)]*\\))?['"\`\\s)]*(?:=>|->|[:=,]|\\b(?:till|mot|to|towards)\\b(?:\\s+the\\b)?)[['"\`\\s({]*`;
  const PAIR = new RegExp(`${party}${between}${step}|${step}${between}${party}`, 'gu');
  const pairsIn = (source: string) => [...source.matchAll(PAIR)].map((match) => match[0]);

  // INVENTED pairs, which say nothing about Torgny's own.
  it.each([
    "const x = { S: 'very_positive' };",
    '{ \'KD\': "positive" }',
    '// Miljöpartiet: mycket positiv',
    '- Liberals (Liberalerna): neutral, leaning positive',
    "[['V', 'very_negative']]",
    "insert into t values ('C', 'leaning_positive')",
    '{"MP": "very_negative"}',
    "const y = { very_positive: ['M', 'L'] };",
    '// very positive to the Moderates',
  ])('finds one in a sample: %s', (sample) => {
    expect(pairsIn(sample)).toHaveLength(1);
  });

  it('does not take the parties or the scale by themselves for one', () => {
    const source = published['../supabase/functions/_shared/partyAttitudes.ts'] ?? '';
    expect(source).toContain('very_positive');
    expect(source).toContain('Socialdemokraterna');
    expect(pairsIn(source)).toEqual([]);
  });

  it('gives no party a step in the site, the functions or the migrations', () => {
    const all = Object.entries({ ...sources, ...published }).filter(([path]) => !isTest(path));
    const paths = all.map(([path]) => path);
    expect(paths).toContain('./editorial/AttitudesPage.tsx');
    expect(paths).toContain('../supabase/functions/_shared/draftPrompt.ts');
    expect(paths).toContain('../supabase/migrations/20261222090000_party_attitudes.sql');
    // Only the file: a failure is also printed in a public log.
    expect(all.filter(([, source]) => pairsIn(source).length > 0).map(([path]) => path)).toEqual(
      [],
    );
  });
});
