import type { Article } from '../domain/article';

/** A snake_case article row as returned by the `articles` edge function. */
export function makeArticleRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: '00000000-0000-0000-0000-000000000001',
    slug: 'europa-behover-en-gemensam-energipolitik',
    language: 'sv',
    origin: 'editorial',
    status: 'published',
    headline: 'Europa behöver en gemensam energipolitik',
    standfirst: 'När priserna skenar visar sig splittringen.',
    body: 'Första stycket.\n\nAndra stycket.',
    author_name: 'Torgnys redaktion',
    topic: 'Europa',
    lead_image_url: 'https://example.org/europa.jpg',
    published_at: '2026-12-01T07:00:00Z',
    updated_at: '2026-12-02T07:00:00Z',
    ...overrides,
  };
}

/** A fully populated domain Article. */
export function makeArticle(overrides: Partial<Article> = {}): Article {
  return {
    id: '00000000-0000-0000-0000-000000000001',
    slug: 'europa-behover-en-gemensam-energipolitik',
    language: 'sv',
    origin: 'editorial',
    headline: 'Europa behöver en gemensam energipolitik',
    standfirst: 'När priserna skenar visar sig splittringen.',
    body: 'Första stycket.\n\nAndra stycket.',
    authorName: 'Torgnys redaktion',
    topic: 'Europa',
    leadImageUrl: 'https://example.org/europa.jpg',
    publishedAt: '2026-12-01T07:00:00Z',
    updatedAt: '2026-12-02T07:00:00Z',
    ...overrides,
  };
}
