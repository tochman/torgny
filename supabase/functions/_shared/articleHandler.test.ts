import { describe, expect, it, vi } from 'vitest';
import {
  type ArticleRepository,
  type ArticleRow,
  type ArticleSummaryRow,
  handleArticlesRequest,
} from './articleHandler.ts';

const publishedRow: ArticleRow = {
  id: '00000000-0000-0000-0000-000000000001',
  slug: 'europa-behover-en-gemensam-energipolitik',
  language: 'sv',
  origin: 'editorial',
  status: 'published',
  headline: 'Europa behöver en gemensam energipolitik',
  standfirst: 'Ingress',
  body: 'Brödtext',
  author_name: 'Torgnys redaktion',
  topic: 'Europa',
  lead_image_url: null,
  published_at: '2026-12-01T07:00:00Z',
  updated_at: '2026-12-01T07:00:00Z',
};

const summaryRow: ArticleSummaryRow = {
  slug: publishedRow.slug,
  language: 'sv',
  headline: publishedRow.headline,
  standfirst: publishedRow.standfirst,
  published_at: publishedRow.published_at,
};

/** In-memory fake that, like the real repository, only returns published rows. */
function fakeRepository(rows: ArticleRow[] = [publishedRow]): ArticleRepository {
  return {
    findPublishedBySlug: vi.fn(async (slug: string) => {
      return rows.find((row) => row.slug === slug && row.status === 'published') ?? null;
    }),
    listPublished: vi.fn(async () => [summaryRow]),
  };
}

const silentLogger = { error: vi.fn() };

describe('handleArticlesRequest', () => {
  it('returns 200 with the article for a published slug', async () => {
    const result = await handleArticlesRequest(
      { action: 'get', slug: publishedRow.slug },
      fakeRepository(),
      silentLogger,
    );
    expect(result).toEqual({ status: 200, body: { article: publishedRow } });
  });

  it('returns 404 for an unknown slug', async () => {
    const result = await handleArticlesRequest(
      { action: 'get', slug: 'finns-inte' },
      fakeRepository(),
      silentLogger,
    );
    expect(result.status).toBe(404);
    expect(result.body).toEqual({ error: 'Article not found.' });
  });

  it('returns 404 for a draft slug, without revealing it', async () => {
    const draft: ArticleRow = { ...publishedRow, slug: 'utkast', status: 'draft' };
    const result = await handleArticlesRequest(
      { action: 'get', slug: 'utkast' },
      fakeRepository([draft]),
      silentLogger,
    );
    expect(result.status).toBe(404);
    expect(JSON.stringify(result.body)).not.toContain(draft.headline);
  });

  it('returns 400 for a malformed slug without calling the repository', async () => {
    const repo = fakeRepository();
    const result = await handleArticlesRequest(
      { action: 'get', slug: "x'; drop table articles;--" },
      repo,
      silentLogger,
    );
    expect(result.status).toBe(400);
    expect(repo.findPublishedBySlug).not.toHaveBeenCalled();
  });

  it('returns 400 for an unknown action or a non-object body', async () => {
    expect((await handleArticlesRequest({ action: 'delete' }, fakeRepository())).status).toBe(400);
    expect((await handleArticlesRequest(null, fakeRepository())).status).toBe(400);
  });

  it('returns 500 with a generic message and logs when the repository throws', async () => {
    const logger = { error: vi.fn() };
    const repo: ArticleRepository = {
      findPublishedBySlug: vi.fn(async () => {
        throw new Error('connection refused: secret-host:5432');
      }),
      listPublished: vi.fn(async () => []),
    };
    const result = await handleArticlesRequest(
      { action: 'get', slug: publishedRow.slug },
      repo,
      logger,
    );
    expect(result).toEqual({ status: 500, body: { error: 'Internal error.' } });
    expect(JSON.stringify(result.body)).not.toContain('secret-host');
    expect(logger.error).toHaveBeenCalledOnce();
  });

  it('returns 200 with the published summaries for list', async () => {
    const result = await handleArticlesRequest({ action: 'list' }, fakeRepository(), silentLogger);
    expect(result).toEqual({ status: 200, body: { articles: [summaryRow] } });
  });
});
