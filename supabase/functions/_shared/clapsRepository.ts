// What the function `claps` asks the database for. The service role may run these functions and nobody
// else may (supabase/migrations/20270102090000_article_claps.sql).
import type { ClapsRepository } from './clapsHandler.ts';
import type { DatabaseClient } from './feedRepository.ts';

export function createClapsRepository(client: DatabaseClient): ClapsRepository {
  const call = async <T>(name: string, values: Record<string, unknown>): Promise<T> => {
    const { data, error } = await client.rpc(name, values);
    // Only the code: the database's own message can hold a reader's code and a hash (FR5.3).
    if (error) throw new Error(`database error ${error.code || 'without a code'}`);
    return data as T;
  };

  return {
    get: (article) => call('claps_get', { p_article: article }),
    save: (article, code, claps, addressHash) =>
      call('claps_save', {
        p_article: article,
        p_code: code,
        p_claps: claps,
        p_address_hash: addressHash,
      }),
    takeBack: (article, code) => call('claps_take_back', { p_article: article, p_code: code }),
  };
}
