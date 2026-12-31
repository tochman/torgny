// What the function `pictures` asks the database and the storage for. The service role may run these
// functions and nobody else may (supabase/migrations/20261231120000_contributor_pictures.sql).
import type { DatabaseClient } from './feedRepository.ts';
import type { PicturesRepository } from './picturesHandler.ts';

interface StorageFailure {
  status?: number;
  statusCode?: string;
}

/** The part of Supabase's client that is used here. */
export interface PicturesClient extends DatabaseClient {
  storage: {
    from(bucket: string): {
      download(name: string): PromiseLike<{ data: Blob | null; error: unknown }>;
      remove(names: string[]): PromiseLike<{ data: unknown[] | null; error: unknown }>;
    };
  };
}

const BUCKET = 'contributor-pictures';
const OPEN_BUCKET = 'images';

// Only the code: the storage's own message can hold a name (pictures NFR4.14).
const storageError = ({ statusCode, status }: StorageFailure) =>
  new Error(`storage error ${statusCode ?? status ?? 'without a code'}`);

export function createPicturesRepository(client: PicturesClient): PicturesRepository {
  const call = async (name: string, values?: Record<string, unknown>): Promise<unknown> => {
    const { data, error } = await client.rpc(name, values);
    if (error) throw new Error(`database error ${error.code || 'without a code'}`);
    return data;
  };
  const files = () => client.storage.from(BUCKET);
  const removeFrom = async (bucket: string, names: string[]): Promise<number> => {
    const { data, error } = await client.storage.from(bucket).remove(names);
    if (error) throw storageError(error as StorageFailure);
    return data?.length ?? 0;
  };

  return {
    async isPublic(text, picture) {
      return (await call('public_picture', { p_text: text, p_picture: picture })) === true;
    },
    async file(text, picture) {
      const { data, error } = await files().download(`${text}/${picture}`);
      if (!error) return data;
      const failure = error as StorageFailure;
      // The storage says 400 with this code in the answer, or 404.
      if (failure.statusCode === '404' || failure.status === 404) return null;
      throw storageError(failure);
    },
    async begin() {
      return (await call('pictures_to_delete')) as Awaited<ReturnType<PicturesRepository['begin']>>;
    },
    remove: (names) => removeFrom(BUCKET, names),
    removeImages: (names) => removeFrom(OPEN_BUCKET, names),
    async finish(run, count) {
      await call('pictures_deleted', { p_run: run, p_files: count });
    },
    async late() {
      return (await call('pictures_late')) === true;
    },
  };
}
