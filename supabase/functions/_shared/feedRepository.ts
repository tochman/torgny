// What the function `feed` asks the database for. The service role may run these functions and
// nobody else may (supabase/migrations/20261217090000_source_analyses.sql).
import type { FeedRepository, KnownAnalysis } from './feedHandler.ts';

/** The part of Supabase's client that is used here. */
export interface DatabaseClient {
  rpc(
    name: string,
    values?: Record<string, unknown>,
  ): PromiseLike<{ data: unknown; error: { code?: string } | null }>;
}

export function createFeedRepository(client: DatabaseClient): FeedRepository {
  const call = async (name: string, values?: Record<string, unknown>): Promise<unknown> => {
    const { data, error } = await client.rpc(name, values);
    // Only the code: the database's own message can hold a whole analysis (NFR3).
    if (error) throw new Error(`database error ${error.code || 'without a code'}`);
    return data;
  };

  return {
    async sources() {
      const rows = (await call('feed_sources')) as { id: string; feed_url: string }[];
      return rows.map((row) => ({ id: row.id, feedUrl: row.feed_url }));
    },
    async known(source) {
      return (await call('feed_known', { p_source: source })) as {
        analyses: KnownAnalysis[];
        failed: string[];
      };
    },
    async store(source, analysis) {
      await call('feed_store', { p_source: source, p_content: analysis });
    },
    async recordFailure(source, id, reason, detail) {
      await call('feed_fail', {
        p_source: source,
        p_id: id,
        p_reason: reason,
        p_detail: detail ?? null,
      });
    },
    async recordRead(source, wanted) {
      await call('feed_read_done', {
        p_source: source,
        p_wanted: wanted,
        p_failure: null,
        p_detail: null,
      });
    },
    async recordFailedRead(source, reason, detail) {
      await call('feed_read_done', {
        p_source: source,
        p_wanted: null,
        p_failure: reason,
        p_detail: detail ?? null,
      });
    },
    async isReadKey(key) {
      return (await call('feed_check_key', { p_key: key })) === true;
    },
  };
}
