// Supabase Edge Function `articles` (Deno runtime).
// Reads published content with the anon key, so row-level security applies,
// and filters on status = 'published' and the ad period as a second guard (FR2.7, NFR4, NFR6).
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  type AdRow,
  type ArticleDatesRow,
  type ArticleRepository,
  type ArticleRow,
  type ArticleSummaryRow,
  type ContributorRow,
  type CorrectionRow,
  type FilterOptionsRow,
  type LanguageVersionLinkRow,
  type LanguageVersionRow,
  type ListFilter,
  type SearchFilter,
  type TranslationRow,
  handleArticlesRequest,
} from '../_shared/articleHandler.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ARTICLE_COLUMNS =
  'id, slug, language, origin, status, format, sections, coverage_area, topic, contributor_id, ' +
  'paired_article_id, headline, standfirst, body, lead_image_url, lead_image_alt, lead_image_credit, ' +
  'lead_image_source_url, provenance, published_at, updated_at';
const CONTRIBUTOR_REF_COLUMNS = 'slug, name, role, portrait_url, portrait_alt';
const SUMMARY_COLUMNS =
  'id, slug, language, origin, format, sections, coverage_area, topic, paired_article_id, headline, standfirst, ' +
  'body_word_count, lead_image_url, lead_image_alt, published_at, source_name:provenance->analysis->>source, ' +
  `contributor:contributors(${CONTRIBUTOR_REF_COLUMNS})`;
const CONTRIBUTOR_COLUMNS = `id, ${CONTRIBUTOR_REF_COLUMNS}, language, bio, topics`;
const AD_COLUMNS = 'id, sponsor_name, headline, body, image_url, image_alt, link_url, published_at';

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function createSupabase(): SupabaseClient {
  // Both values are injected by the Supabase edge runtime; never hard-coded.
  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!url || !anonKey) {
    throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY must be set in the edge runtime.');
  }
  return createClient(url, anonKey, { auth: { persistSession: false } });
}

function publishedSummaries(supabase: SupabaseClient, count = false) {
  return supabase
    .from('articles')
    .select(SUMMARY_COLUMNS, count ? { count: 'exact' } : undefined)
    .eq('status', 'published');
}

/** Rows fetched by id come in any order: puts them back in the order of `ids`. */
function inOrder<T extends { id: string }>(rows: T[], ids: string[]): T[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

function createRepository(supabase: SupabaseClient): ArticleRepository {
  return {
    async findPublishedBySlug(slug) {
      const { data, error } = await supabase
        .from('articles')
        .select(ARTICLE_COLUMNS)
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle();
      if (error) throw error;
      return (data as ArticleRow | null) ?? null;
    },
    async findPublishedSummaryById(id) {
      const { data, error } = await publishedSummaries(supabase).eq('id', id).maybeSingle();
      if (error) throw error;
      return (data as ArticleSummaryRow | null) ?? null;
    },
    async findPublishedSummaries(column, values) {
      const { data, error } = await publishedSummaries(supabase).in(column, values);
      if (error) throw error;
      return (data as unknown as ArticleSummaryRow[] | null) ?? [];
    },
    async findPublishedPairingTo(id) {
      const { data, error } = await publishedSummaries(supabase)
        .eq('paired_article_id', id)
        .order('published_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return (data as ArticleSummaryRow | null) ?? null;
    },
    async findPublishedLanguageVersion(analysisId, language) {
      const { data, error } = await supabase
        .from('articles')
        .select('slug, headline, language')
        .eq('provenance->analysis->>id', analysisId)
        .neq('language', language)
        .eq('status', 'published')
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return (data as LanguageVersionRow | null) ?? null;
    },
    // The links are in a schema that readers cannot reach. This function gives what is public of them.
    async findTranslations(ids) {
      const { data, error } = await supabase.rpc('article_translations', { p_ids: ids });
      if (error) throw error;
      return (data as TranslationRow[] | null) ?? [];
    },
    async findLanguageVersions(ids) {
      const { data, error } = await supabase.rpc('language_versions', { p_ids: ids });
      if (error) throw error;
      return (data as LanguageVersionLinkRow[] | null) ?? [];
    },
    async findCorrections(id) {
      const { data, error } = await supabase.rpc('article_corrections', { p_article: id });
      if (error) throw error;
      return (data as CorrectionRow[] | null) ?? [];
    },
    async findDates(id) {
      const { data, error } = await supabase.rpc('article_dates', { p_article: id }).maybeSingle();
      if (error) throw error;
      return (data as ArticleDatesRow | null) ?? null;
    },
    async listPublished(filter: ListFilter) {
      // With a reader's language, the database function also has the filters: which of two versions is
      // shown depends on whether both match them.
      let query = filter.readerLanguage
        ? supabase
            .rpc(
              'articles_for_reader',
              {
                p_reader_language: filter.readerLanguage,
                p_section: filter.section,
                p_coverage: filter.coverage,
                p_format: filter.format,
                p_topic: filter.topic,
                p_contributors: filter.contributorId && [filter.contributorId],
                p_origin: filter.origin,
                p_exclude_origin: filter.excludeOrigin,
              },
              { count: 'exact' },
            )
            .select(SUMMARY_COLUMNS)
            .eq('status', 'published')
        : publishedSummaries(supabase, true);
      if (filter.section) query = query.contains('sections', [filter.section]);
      if (filter.coverage) query = query.eq('coverage_area', filter.coverage);
      if (filter.format) query = query.eq('format', filter.format);
      if (filter.topic !== undefined) query = query.eq('topic', filter.topic);
      if (filter.language) query = query.eq('language', filter.language);
      if (filter.contributorId) query = query.eq('contributor_id', filter.contributorId);
      if (filter.origin) query = query.eq('origin', filter.origin);
      if (filter.excludeOrigin) query = query.neq('origin', filter.excludeOrigin);
      const { data, error, count } = await query
        .order('published_at', { ascending: false })
        .order('id', { ascending: true })
        .range(filter.offset, filter.offset + filter.limit - 1);
      if (error) throw error;
      // The select string is built from constants, so supabase-js cannot infer the row type.
      return { rows: (data as unknown as ArticleSummaryRow[] | null) ?? [], total: count ?? 0 };
    },
    async searchPublished(query: string, filter: SearchFilter) {
      const { data: found, error } = await supabase
        .rpc('search_articles', {
          p_query: query,
          p_language: filter.language ?? null,
          p_topic: filter.topic ?? null,
          p_format: filter.format ?? null,
          p_coverage: filter.coverage ?? null,
          p_section: filter.section ?? null,
          p_limit: filter.limit,
          p_offset: filter.offset,
          p_reader_language: filter.readerLanguage ?? null,
        })
        .single();
      if (error) throw error;
      const { ids, total } = found as { ids: string[]; total: number };
      if (ids.length === 0) return { rows: [], total };

      const { data, error: rowsError } = await publishedSummaries(supabase).in('id', ids);
      if (rowsError) throw rowsError;
      return { rows: inOrder((data as unknown as ArticleSummaryRow[] | null) ?? [], ids), total };
    },
    async filterOptions({ section, coverage }) {
      const { data, error } = await supabase
        .rpc('article_filter_options', {
          p_section: section ?? null,
          p_coverage: coverage ?? null,
        })
        .single();
      if (error) throw error;
      return data as FilterOptionsRow;
    },
    async newestActiveAd(placement, now) {
      const at = now.toISOString();
      const { data, error } = await supabase
        .from('ads')
        .select(AD_COLUMNS)
        .eq('status', 'published')
        .eq('placement', placement)
        .lte('starts_at', at)
        .or(`ends_at.is.null,ends_at.gt."${at}"`)
        .order('published_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return (data as AdRow | null) ?? null;
    },
    async findContributorById(id) {
      const { data, error } = await supabase
        .from('contributors')
        .select(CONTRIBUTOR_COLUMNS)
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return (data as ContributorRow | null) ?? null;
    },
    async findContributorBySlug(slug) {
      const { data, error } = await supabase
        .from('contributors')
        .select(CONTRIBUTOR_COLUMNS)
        .eq('slug', slug)
        .maybeSingle();
      if (error) throw error;
      return (data as ContributorRow | null) ?? null;
    },
    async listContributors() {
      const { data, error } = await supabase
        .from('contributors')
        .select(CONTRIBUTOR_COLUMNS)
        .order('name', { ascending: true });
      if (error) throw error;
      return (data as ContributorRow[] | null) ?? [];
    },
    async searchContributors(query, limit) {
      const { data: found, error } = await supabase.rpc('search_contributors', {
        p_query: query,
        p_limit: limit,
      });
      if (error) throw error;
      const ids = (found as string[] | null) ?? [];
      if (ids.length === 0) return [];

      const { data, error: rowsError } = await supabase
        .from('contributors')
        .select(CONTRIBUTOR_COLUMNS)
        .in('id', ids);
      if (rowsError) throw rowsError;
      return inOrder((data as ContributorRow[] | null) ?? [], ids);
    },
    async countPublishedByContributor(contributorIds, readerLanguage) {
      if (contributorIds.length === 0) return {};
      const articles = readerLanguage
        ? supabase
            .rpc('articles_for_reader', {
              p_reader_language: readerLanguage,
              p_contributors: contributorIds,
            })
            .select('contributor_id')
        : supabase.from('articles').select('contributor_id');
      const { data, error } = await articles
        .eq('status', 'published')
        .in('contributor_id', contributorIds);
      if (error) throw error;
      const counts: Record<string, number> = {};
      for (const row of (data as { contributor_id: string }[] | null) ?? []) {
        counts[row.contributor_id] = (counts[row.contributor_id] ?? 0) + 1;
      }
      return counts;
    },
  };
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return json(405, { error: 'Method not allowed.' });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'Request body must be valid JSON.' });
  }

  let repo: ArticleRepository;
  try {
    repo = createRepository(createSupabase());
  } catch (error) {
    console.error('articles function: configuration error', error);
    return json(500, { error: 'Internal error.' });
  }

  const result = await handleArticlesRequest(body, repo);
  return json(result.status, result.body);
});
