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
  /(?:import|export)\s[^;]*?from\s*['"]([^'"]*(?:@supabase\/[^'"]*|supabaseClient[^'"]*))['"]|import\(\s*['"]([^'"]*(?:@supabase\/[^'"]*|supabaseClient[^'"]*))['"]\s*\)/g;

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
    expect(findForbiddenImports("const m = await import('../resources/supabaseClient');")).toHaveLength(1);
    expect(findForbiddenImports("import { useArticle } from '../resources/useArticle';")).toEqual([]);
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
