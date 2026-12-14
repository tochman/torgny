// Supabase Edge Function `articles` (Deno runtime).
// Reads published articles with the anon key, so row-level security applies,
// and filters on status = 'published' as a second guard (FR2.3).
import { createClient } from '@supabase/supabase-js';
import {
  type ArticleRepository,
  type ArticleRow,
  type ArticleSummaryRow,
  handleArticlesRequest,
} from '../_shared/articleHandler.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ARTICLE_COLUMNS =
  'id, slug, language, origin, status, headline, standfirst, body, author_name, topic, lead_image_url, published_at, updated_at';
const SUMMARY_COLUMNS = 'slug, language, headline, standfirst, published_at';

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function createRepository(): ArticleRepository {
  // Both values are injected by the Supabase edge runtime; never hard-coded.
  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!url || !anonKey) {
    throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY must be set in the edge runtime.');
  }
  const supabase = createClient(url, anonKey, { auth: { persistSession: false } });

  return {
    async findPublishedBySlug(slug: string): Promise<ArticleRow | null> {
      const { data, error } = await supabase
        .from('articles')
        .select(ARTICLE_COLUMNS)
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle();
      if (error) throw error;
      return (data as ArticleRow | null) ?? null;
    },
    async listPublished(): Promise<ArticleSummaryRow[]> {
      const { data, error } = await supabase
        .from('articles')
        .select(SUMMARY_COLUMNS)
        .eq('status', 'published')
        .order('published_at', { ascending: false });
      if (error) throw error;
      return (data as ArticleSummaryRow[] | null) ?? [];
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
    repo = createRepository();
  } catch (error) {
    console.error('articles function: configuration error', error);
    return json(500, { error: 'Internal error.' });
  }

  const result = await handleArticlesRequest(body, repo);
  return json(result.status, result.body);
});
