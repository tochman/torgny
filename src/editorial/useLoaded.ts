import { useCallback, useEffect, useRef, useState } from 'react';
import type { Result } from '../domain/article';
import type { EditorialError } from '../resources/editorialResource';
import { useSession } from './sessionContext';

export interface Loaded<T> {
  /** Stays while it is loaded again. */
  data: T | null;
  error: EditorialError | null;
  reload: () => void;
  /** Takes over a newer answer that the page already has, such as that of a save. */
  replace: (data: T) => void;
}

/** Loads a list when the page opens. `request` must be a function that never changes. */
export function useLoaded<T>(request: () => Promise<Result<T, EditorialError>>): Loaded<T> {
  const { run } = useSession();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<EditorialError | null>(null);
  const [attempt, setAttempt] = useState(0);
  /** Goes up when the data is replaced: what was asked for before that is then too old to show. */
  const replaced = useRef(0);

  useEffect(() => {
    let active = true;
    const before = replaced.current;
    void run(request()).then((result) => {
      if (!active || replaced.current !== before) return;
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
  const replace = useCallback((next: T) => {
    replaced.current += 1;
    setData(next);
    setError(null);
  }, []);
  return { data, error, reload, replace };
}
