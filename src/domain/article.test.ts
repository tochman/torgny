import { describe, expect, it } from 'vitest';
import { InvalidArticleDataError, toArticle, toArticleSummary } from './article';
import { makeArticleRow } from '../test/factories';

describe('toArticle', () => {
  it('maps a full snake_case row to a camelCase Article', () => {
    expect(toArticle(makeArticleRow())).toEqual({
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
    });
  });

  it('omits missing optional fields instead of keeping null or blank values (FR1.5)', () => {
    const article = toArticle(
      makeArticleRow({ standfirst: null, topic: '   ', lead_image_url: undefined }),
    );
    expect(article).not.toHaveProperty('standfirst');
    expect(article).not.toHaveProperty('topic');
    expect(article).not.toHaveProperty('leadImageUrl');
  });

  it('rejects an unsupported language', () => {
    expect(() => toArticle(makeArticleRow({ language: 'de' }))).toThrow(InvalidArticleDataError);
  });

  it('rejects an unknown origin, a missing required field and a non-object', () => {
    expect(() => toArticle(makeArticleRow({ origin: 'advertorial' }))).toThrow(
      InvalidArticleDataError,
    );
    expect(() => toArticle(makeArticleRow({ headline: '' }))).toThrow(InvalidArticleDataError);
    expect(() => toArticle(makeArticleRow({ topic: 42 }))).toThrow(InvalidArticleDataError);
    expect(() => toArticle(null)).toThrow(InvalidArticleDataError);
  });
});

describe('toArticleSummary', () => {
  it('maps a summary row and omits a missing standfirst', () => {
    expect(
      toArticleSummary({
        slug: 'a-b',
        language: 'en',
        headline: 'Headline',
        standfirst: null,
        published_at: '2026-12-05T08:30:00Z',
      }),
    ).toEqual({ slug: 'a-b', language: 'en', headline: 'Headline', publishedAt: '2026-12-05T08:30:00Z' });
  });
});
