// An in-memory ArticleRepository over the sample site data. The stubbed function
// runs the real request handler on top of it, so the stub follows the same contract
// as production (Cypress and the Lighthouse stub server both use it).
import type {
  AdRow,
  ArticleRepository,
  ArticleRow,
  ArticleSummaryRow,
  ContributorRefRow,
  ContributorRow,
  ListFilter,
  PageScope,
} from '../../supabase/functions/_shared/articleHandler.ts';
import type { SiteData } from '../fixtures/site.ts';

function wordCount(body: string): number {
  const trimmed = body.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length;
}

function newestFirst(a: { published_at: string | null; id: string }, b: { published_at: string | null; id: string }) {
  return (b.published_at ?? '').localeCompare(a.published_at ?? '') || a.id.localeCompare(b.id);
}

function onPage(row: ArticleRow, { section, coverage }: PageScope): boolean {
  return (!section || row.sections.includes(section)) && (!coverage || row.coverage_area === coverage);
}

function distinct(values: (string | null)[]): string[] {
  return [...new Set(values.filter((value): value is string => !!value?.trim()))].sort();
}

/** Words are runs of letters and digits, as in the database's search_words. */
function words(text: string | null): string[] {
  return (text ?? '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

/** Whether a word in the text starts with `word`. The database also knows inflected forms. */
function holds(text: string | null, word: string): boolean {
  return words(text).some((candidate) => candidate.startsWith(word));
}

export function createInMemoryRepository(site: SiteData): ArticleRepository {
  const published = site.articles.filter((row) => row.status === 'published').sort(newestFirst);

  const contributorRef = (id: string | null): ContributorRefRow | null => {
    const row = site.contributors.find((contributor) => contributor.id === id);
    return row
      ? { slug: row.slug, name: row.name, role: row.role, portrait_url: row.portrait_url, portrait_alt: row.portrait_alt }
      : null;
  };

  const analysisOf = (row: ArticleRow) =>
    (row.provenance as { analysis?: { id: string; source: string } } | null)?.analysis;
  const sourceName = (row: ArticleRow): string | null => analysisOf(row)?.source ?? null;

  const summary = (row: ArticleRow): ArticleSummaryRow => ({
    id: row.id,
    slug: row.slug,
    language: row.language,
    origin: row.origin,
    format: row.format,
    sections: row.sections,
    coverage_area: row.coverage_area,
    topic: row.topic,
    paired_article_id: row.paired_article_id,
    headline: row.headline,
    standfirst: row.standfirst,
    body_word_count: wordCount(row.body),
    lead_image_url: row.lead_image_url,
    lead_image_alt: row.lead_image_alt,
    published_at: row.published_at,
    contributor: contributorRef(row.contributor_id),
    source_name: sourceName(row),
  });

  const matches = (row: ArticleRow, filter: ListFilter) =>
    onPage(row, filter) &&
    (!filter.format || row.format === filter.format) &&
    (filter.topic === undefined || row.topic === filter.topic) &&
    (!filter.language || row.language === filter.language) &&
    (!filter.contributorId || row.contributor_id === filter.contributorId) &&
    (!filter.origin || row.origin === filter.origin) &&
    (!filter.excludeOrigin || row.origin !== filter.excludeOrigin);

  return {
    async findPublishedBySlug(slug) {
      return published.find((row) => row.slug === slug) ?? null;
    },
    async findPublishedSummaryById(id) {
      const row = published.find((candidate) => candidate.id === id);
      return row ? summary(row) : null;
    },
    async findPublishedPairingTo(id) {
      const row = published.find((candidate) => candidate.paired_article_id === id && candidate.format === 'opposing_view');
      return row ? summary(row) : null;
    },
    async findPublishedLanguageVersion(analysisId, language) {
      const row = published.find((candidate) => candidate.language !== language && analysisOf(candidate)?.id === analysisId);
      return row ? { slug: row.slug, headline: row.headline, language: row.language } : null;
    },
    async listPublished(filter) {
      const rows = published.filter((row) => matches(row, filter));
      return { rows: rows.slice(filter.offset, filter.offset + filter.limit).map(summary), total: rows.length };
    },
    async searchPublished(query, filter) {
      const searched = words(query);
      // Same fields, scores and order as the database function search_articles.
      const hits = published
        .filter((row) => matches(row, filter))
        .map((row) => {
          const fields: [number, string | null][] = [
            [16, row.headline],
            [8, row.standfirst],
            [4, row.topic],
            [2, contributorRef(row.contributor_id)?.name ?? sourceName(row)],
            [1, row.body],
          ];
          const everyWord = searched.every((word) => fields.some(([, text]) => holds(text, word)));
          const score = fields
            .filter(([, text]) => searched.some((word) => holds(text, word)))
            .reduce((sum, [points]) => sum + points, 0);
          return { row, everyWord, score };
        })
        .filter((hit) => searched.length > 0 && hit.everyWord)
        .sort((a, b) => b.score - a.score || newestFirst(a.row, b.row));
      return {
        rows: hits.slice(filter.offset, filter.offset + filter.limit).map((hit) => summary(hit.row)),
        total: hits.length,
      };
    },
    async filterOptions(scope) {
      const rows = published.filter((row) => onPage(row, scope));
      return {
        formats: distinct(rows.map((row) => row.format)),
        coverage_areas: distinct(rows.map((row) => row.coverage_area)),
        topics: distinct(rows.map((row) => row.topic)),
        languages: distinct(rows.map((row) => row.language)),
      };
    },
    async newestActiveAd(placement, now): Promise<AdRow | null> {
      const ad = site.ads
        .filter(
          (row) =>
            row.status === 'published' &&
            row.placement === placement &&
            new Date(row.starts_at) <= now &&
            (row.ends_at === null || now < new Date(row.ends_at)),
        )
        .sort(newestFirst)[0];
      if (!ad) return null;
      return {
        id: ad.id,
        sponsor_name: ad.sponsor_name,
        headline: ad.headline,
        body: ad.body,
        image_url: ad.image_url,
        image_alt: ad.image_alt,
        link_url: ad.link_url,
        published_at: ad.published_at,
      };
    },
    async findContributorById(id): Promise<ContributorRow | null> {
      return site.contributors.find((row) => row.id === id) ?? null;
    },
    async findContributorBySlug(slug) {
      return site.contributors.find((row) => row.slug === slug) ?? null;
    },
    async listContributors() {
      return [...site.contributors].sort((a, b) => a.name.localeCompare(b.name, 'sv'));
    },
    async searchContributors(query, limit) {
      const searched = words(query);
      const inName = (row: ContributorRow) => searched.some((word) => holds(row.name, word));
      return site.contributors
        .filter((row) => {
          const text = [row.name, row.role, ...row.topics].join(' ');
          return searched.length > 0 && searched.every((word) => holds(text, word));
        })
        .sort((a, b) => Number(inName(b)) - Number(inName(a)) || a.name.localeCompare(b.name, 'sv'))
        .slice(0, limit);
    },
    async countPublishedByContributor(ids) {
      const counts: Record<string, number> = {};
      for (const id of ids) counts[id] = published.filter((row) => row.contributor_id === id).length;
      return counts;
    },
  };
}
