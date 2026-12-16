// FR3.4: no module outside src/resources/ may import Supabase or the Supabase client.
// A second check beside the ESLint no-restricted-imports rule.
import { describe, expect, it } from 'vitest';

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
    path.startsWith('./editorial/') || path.startsWith('./resources/editorial');
  const isTest = (path: string) => path.startsWith('./test/') || /\.test\.tsx?$/.test(path);
  const publicSources = Object.entries(sources).filter(([path]) => !isTool(path) && !isTest(path));
  const TOOL_MODULE = /['"][^'"\n]*\/(?:editorial\/|editorial(?:Client|Resource))[^'"\n]*['"]/g;

  it('no public module imports it, except the delayed import in App.tsx', () => {
    expect(publicSources.length).toBeGreaterThan(20);
    const mentions = publicSources.flatMap(([path, source]) =>
      [...source.matchAll(TOOL_MODULE)].map((match) => `${path}: ${match[0]}`),
    );
    expect(mentions).toEqual(["./app/App.tsx: '../editorial/EditorialApp'"]);
    expect(sources['./app/App.tsx']).toContain("import('../editorial/EditorialApp')");
  });

  it('nothing in the site imports the AI library, which belongs to a function (drafts NFR3, NFR6)', () => {
    const users = Object.entries(sources)
      .filter(([path]) => path !== './architecture.test.ts')
      .filter(([, source]) => /@anthropic-ai|claudeWriter|draftHandler/.test(source))
      .map(([path]) => path);
    expect(users).toEqual([]);
  });

  it('nothing in the site imports the attitudes to the parties, which are internal (drafts FR1.2)', () => {
    const users = Object.entries(sources)
      .filter(([, source]) => /(?:from|import\()\s*['"][^'"]*partyAttitudes/.test(source))
      .map(([path]) => path);
    expect(users).toEqual([]);
  });

  it('only the tool imports the full Supabase client', () => {
    const users = Object.entries(sources)
      .filter(([path]) => !isTest(path))
      .filter(([, source]) => source.includes('@supabase/supabase-js'))
      .map(([path]) => path);
    expect(users).toEqual(['./resources/editorialClient.ts']);
  });
});
