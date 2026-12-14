// FR11.1–FR11.3: the production sample content migration only inserts, idempotently,
// and every sample image it references exists with a recorded credit.
// (The database behaviour itself is covered by supabase/tests/content_model.test.sql.)
import { describe, expect, it } from 'vitest';
import migration from '../../supabase/migrations/20261215090100_sample_content.sql?raw';
import credits from '../../public/images/sample/CREDITS.md?raw';

/** The SQL without comment lines, split into statements. */
const statements = migration
  .split('\n')
  .filter((line) => !line.trim().startsWith('--'))
  .join('\n')
  .split(/;\s*\n/)
  .map((statement) => statement.trim())
  .filter((statement) => statement.length > 0);

describe('sample content migration (FR11)', () => {
  it('only inserts: no update, delete, truncate, drop or alter', () => {
    expect(statements.length).toBeGreaterThan(0);
    for (const statement of statements) {
      expect(statement).toMatch(/^insert into public\.(contributors|articles|ads)\b/i);
      expect(statement).not.toMatch(/\b(update|delete|truncate|drop|alter)\b\s/i);
    }
  });

  it('makes every insert repeatable (on conflict do nothing, or where not exists)', () => {
    for (const statement of statements) {
      expect(statement).toMatch(/on conflict \(slug\) do nothing$|where not exists \(/i);
    }
  });

  it('names the agreed fictional contributors and sponsor', () => {
    for (const name of ['Bart Ketling', 'Erik Lund', 'Sofia Nilsson', 'Torgny EU-monitor', 'Nordic Energy Group']) {
      expect(migration).toContain(`'${name}'`);
    }
  });

  it('covers every homepage format and every section', () => {
    for (const format of ['analysis', 'big_question', 'opposing_view', 'notice', 'eu_monitor']) {
      expect(migration).toContain(`'${format}'`);
    }
    for (const section of ['politik', 'eu', 'analys', 'debatt', 'ideer']) {
      expect(migration).toMatch(new RegExp(`array\\[[^\\]]*'${section}'`));
    }
  });

  it('references only self-hosted sample images that have a credit (FR11.2)', () => {
    const images = [...new Set(migration.match(/\/images\/sample\/[a-z0-9-]+\.webp/g) ?? [])];
    expect(images.length).toBeGreaterThan(5);
    for (const image of images) {
      const file = image.replace('/images/sample/', '');
      expect(credits, `${file} needs a line in CREDITS.md`).toContain(`\`${file}\``);
    }
  });
});
