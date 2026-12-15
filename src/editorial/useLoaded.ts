import { useCallback, useEffect, useState } from 'react';
import type { Result } from '../domain/article';
import type { EditorialError } from '../resources/editorialResource';
import { useSession } from './sessionContext';

export interface Loaded<T> {
  /** Stays while it is loaded again. */
  data: T | null;
  error: EditorialError | null;
  reload: () => void;
}

/** Loads a list when the page opens. `request` must be a function that never changes. */
export function useLoaded<T>(request: () => Promise<Result<T, EditorialError>>): Loaded<T> {
  const { run } = useSession();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<EditorialError | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void run(request()).then((result) => {
      if (!active) return;
      if (result.ok) setData(result.data);
      setError(result.ok ? null : result.error);
    });
    return () => {
      active = false;
    };
  }, [request, run, attempt]);

  const reload = useCallback(() => {
    setError(null);
    setAttempt((now) => now + 1);
  }, []);
  return { data, error, reload };
}
